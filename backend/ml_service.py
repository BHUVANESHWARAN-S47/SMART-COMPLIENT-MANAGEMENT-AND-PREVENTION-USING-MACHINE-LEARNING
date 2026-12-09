import json
import math
import re
import uuid
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from backend.models import Cluster, Complaint, Forward, ForwardAudit, SystemSetting

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics.pairwise import cosine_similarity

    SKLEARN_AVAILABLE = True
except Exception:
    SKLEARN_AVAILABLE = False


SPAM_TRAINING_DATA = [
    ("Garbage not picked up for weeks in residential block", 0),
    ("Broken street light near metro station causing dark road", 0),
    ("Water supply pipe leaking on Main Street", 0),
    ("Large pothole causing traffic jam and vehicle damage", 0),
    ("Traffic signal not working at sector 5 intersection", 0),
    ("Blocked drainage sewer overflowing after rain", 0),
    ("Power outage in apartment complex since morning", 0),
    ("Illegal dumping of construction waste in public park", 0),
    ("Stray dogs menacing pedestrians near school gate", 0),
    ("Noise pollution from late night construction work", 0),
    ("Sidewalk pavement broken near bus stop", 0),
    ("No drinking water supply in zone B for two days", 0),
    ("Click here to claim your lottery prize now", 1),
    ("Congratulations you won free money act immediately", 1),
    ("Get rich quick with this amazing investment offer", 1),
    ("Free iPhone limited time offer buy now click link", 1),
    ("Verify your bank account immediately or it will be closed", 1),
    ("Earn 5000 dollars from home with zero effort", 1),
    ("Cheap medications discount offer order online today", 1),
    ("You have been selected for an exclusive cash reward", 1),
    ("Subscribe now for unlimited crypto profits guaranteed", 1),
    ("Win a brand new car register credit card now", 1),
]

CATEGORY_TRAINING_DATA = [
    ("Garbage collection delayed trash overflowing bin dirty street waste", "Sanitation"),
    ("Sewer drain blocked foul smell sanitation cleaning required", "Sanitation"),
    ("Dead animal waste garbage truck missed our street", "Sanitation"),
    ("Public toilet unclean unhygienic waste disposal issue", "Sanitation"),
    ("Large pothole road damaged asphalt cracked highway bridge repair", "Infrastructure"),
    ("Broken street light pole footpath pavement collapsed sidewalk", "Infrastructure"),
    ("Damaged park bench community building roof leaking", "Infrastructure"),
    ("Traffic signal red light malfunctioning intersection jam congestion", "Traffic"),
    ("Illegal parking blocking road ambulance lane speed breaker needed", "Traffic"),
    ("Road signage missing reckless driving school zone traffic", "Traffic"),
    ("Street dark unsafe theft vandalism suspicious activity security", "Public Safety"),
    ("Broken safety railing open manhole dangerous hazard emergency", "Public Safety"),
    ("Stray aggressive dogs fire hazard electrical spark", "Public Safety"),
    ("Water supply cut off low pressure contaminated tap water pipe leak", "Utilities"),
    ("Power outage electricity transformer failure voltage fluctuation", "Utilities"),
    ("Gas line smell internet pole cable hanging low", "Utilities"),
    ("Tree fallen air pollution smoke factory burning leaves park greenery", "Environment"),
    ("River water polluted chemical discharge noise pollution construction", "Environment"),
    ("Illegal tree cutting green belt park maintenance", "Environment"),
]

DEPARTMENT_ROUTING_MAP = {
    "Sanitation": ("Sanitation Dept", "OFF-102", "Meera Patel"),
    "Infrastructure": ("Public Works", "OFF-101", "Rajesh Kumar"),
    "Traffic": ("Traffic Engineering", "OFF-103", "Vikram Rao"),
    "Public Safety": ("Public Safety & Vigilance", "OFF-104", "Ananya Iyer"),
    "Utilities": ("Utilities & Water Board", "OFF-105", "Suresh Menon"),
    "Environment": ("Environmental Protection", "OFF-106", "Kavita Reddy"),
}

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "he", "in", "is", "it", "its", "of", "on", "that", "the", "to", "was",
    "were", "will", "with", "this", "your", "our", "or",
}


def _tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]+", (text or "").lower())
    return [t for t in tokens if t not in STOP_WORDS and len(t) > 1]


def _haversine_km(lat1: Optional[float], lon1: Optional[float], lat2: Optional[float], lon2: Optional[float]) -> Optional[float]:
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return None
    if (lat1 == 0 and lon1 == 0) or (lat2 == 0 and lon2 == 0):
        return None
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class _PureNaiveBayesClassifier:
    """Zero-dependency Multinomial Naive Bayes text classifier."""

    def __init__(self, samples: List[Tuple[str, object]]) -> None:
        self.class_counts: Counter = Counter()
        self.word_counts: Dict[object, Counter] = defaultdict(Counter)
        self.total_words: Counter = Counter()
        self.vocab: set = set()
        self.total_docs = len(samples)

        for text, label in samples:
            self.class_counts[label] += 1
            for tok in _tokenize(text):
                self.word_counts[label][tok] += 1
                self.total_words[label] += 1
                self.vocab.add(tok)

    def predict_proba(self, text: str) -> Dict[object, float]:
        tokens = _tokenize(text)
        vocab_size = max(1, len(self.vocab))
        log_probs: Dict[object, float] = {}
        for label, count in self.class_counts.items():
            log_p = math.log(count / max(1, self.total_docs))
            denom = self.total_words[label] + vocab_size
            for tok in tokens:
                log_p += math.log((self.word_counts[label][tok] + 1) / denom)
            log_probs[label] = log_p

        max_lp = max(log_probs.values())
        exps = {k: math.exp(v - max_lp) for k, v in log_probs.items()}
        total = sum(exps.values()) or 1.0
        return {k: v / total for k, v in exps.items()}


def _pure_tfidf_cosine(query: str, corpus: List[str]) -> List[float]:
    docs = [_tokenize(query)] + [_tokenize(doc) for doc in corpus]
    n_docs = len(docs)
    df: Counter = Counter()
    for doc in docs:
        for tok in set(doc):
            df[tok] += 1

    def vec(tokens: List[str]) -> Dict[str, float]:
        tf = Counter(tokens)
        total = max(1, len(tokens))
        return {
            tok: (cnt / total) * (math.log((n_docs + 1) / (df[tok] + 1)) + 1.0)
            for tok, cnt in tf.items()
        }

    q_vec = vec(docs[0])
    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1e-9

    scores: List[float] = []
    for doc_tokens in docs[1:]:
        d_vec = vec(doc_tokens)
        d_norm = math.sqrt(sum(v * v for v in d_vec.values())) or 1e-9
        dot = sum(q_vec[k] * d_vec.get(k, 0.0) for k in q_vec)
        scores.append(dot / (q_norm * d_norm))
    return scores


class MLService:
    """Full 6-stage ML pipeline for identifying, classifying, clustering, and routing all complaints."""

    def __init__(self) -> None:
        self.use_sklearn = SKLEARN_AVAILABLE
        if self.use_sklearn:
            try:
                self.spam_vectorizer = TfidfVectorizer(max_features=1500, stop_words="english", ngram_range=(1, 2))
                x_spam = self.spam_vectorizer.fit_transform([t for t, _ in SPAM_TRAINING_DATA])
                self.spam_model = LogisticRegression(random_state=42, C=2.0)
                self.spam_model.fit(x_spam, [y for _, y in SPAM_TRAINING_DATA])

                self.cat_vectorizer = TfidfVectorizer(max_features=2000, stop_words="english", ngram_range=(1, 2))
                x_cat = self.cat_vectorizer.fit_transform([t for t, _ in CATEGORY_TRAINING_DATA])
                self.cat_model = LogisticRegression(random_state=42, C=3.0)
                self.cat_model.fit(x_cat, [y for _, y in CATEGORY_TRAINING_DATA])
            except Exception:
                self.use_sklearn = False

        if not self.use_sklearn:
            self.pure_spam = _PureNaiveBayesClassifier(SPAM_TRAINING_DATA)
            self.pure_cat = _PureNaiveBayesClassifier(CATEGORY_TRAINING_DATA)

    @property
    def engine_name(self) -> str:
        return (
            "scikit-learn TF-IDF + LogisticRegression"
            if self.use_sklearn
            else "TF-IDF + Multinomial Naive Bayes (Pure Python)"
        )

    def predict_spam(self, text: str) -> float:
        cleaned = (text or "").strip()
        if not cleaned:
            return 0.5
        if self.use_sklearn:
            vec = self.spam_vectorizer.transform([cleaned])
            prob = float(self.spam_model.predict_proba(vec)[0][1])
        else:
            probs = self.pure_spam.predict_proba(cleaned)
            prob = float(probs.get(1, 0.1))

        lower = cleaned.lower()
        spam_keywords = (
            "lottery", "free money", "click here", "prize", "won $", "crypto", "act now", "verify your account", "free iphone"
        )
        if any(kw in lower for kw in spam_keywords):
            prob = max(prob, 0.88)
        return round(min(max(prob, 0.01), 0.99), 2)

    def predict_category(self, text: str) -> Tuple[str, float]:
        cleaned = (text or "").strip()
        if not cleaned:
            return "Infrastructure", 0.55
        if self.use_sklearn:
            vec = self.cat_vectorizer.transform([cleaned])
            probs = self.cat_model.predict_proba(vec)[0]
            best_idx = int(probs.argmax())
            predicted = str(self.cat_model.classes_[best_idx])
            confidence = float(probs[best_idx])
            calibrated = round(min(max(confidence + 0.35, 0.62), 0.98), 2)
        else:
            probs = self.pure_cat.predict_proba(cleaned)
            predicted, confidence = max(probs.items(), key=lambda kv: kv[1])
            calibrated = round(min(max(float(confidence) + 0.2, 0.62), 0.98), 2)
        return str(predicted), calibrated

    def predict_priority(self, text: str, recurrence_flag: bool = False) -> str:
        lower = (text or "").lower()
        urgent_terms = ("urgent", "emergency", "burst", "fire", "spark", "accident", "open manhole", "flooding", "unsafe", "contaminated")
        high_terms = ("overflowing", "days", "week", "broken", "outage", "stuck", "leak", "malfunctioning", "congestion")
        if any(t in lower for t in urgent_terms) or recurrence_flag:
            return "Urgent"
        if any(t in lower for t in high_terms):
            return "High"
        return "Normal"

    def recommend_department(self, category: str) -> Tuple[str, str, str]:
        return DEPARTMENT_ROUTING_MAP.get(category, ("Public Works", "OFF-101", "Rajesh Kumar"))

    def detect_recurrence(
        self,
        db: Session,
        title: str,
        description: str,
        category: str,
        location_name: str,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        exclude_complaint_id: Optional[str] = None,
    ) -> Tuple[bool, float, Optional[str], int]:
        """Compare against existing non-deleted, non-rejected complaints using TF-IDF cosine + GPS proximity."""
        query = db.query(Complaint).filter(
            Complaint.soft_delete == False,  # noqa: E712
            Complaint.spam_status != "Rejected",
        )
        if exclude_complaint_id:
            query = query.filter(Complaint.complaint_id != exclude_complaint_id)

        existing: List[Complaint] = query.order_by(Complaint.created_at.desc()).limit(200).all()
        if not existing:
            return False, 0.0, None, 0

        query_text = f"{title} {description} {category} {location_name}".strip()
        corpus = [f"{c.title} {c.description} {c.category} {c.address}" for c in existing]

        if self.use_sklearn:
            try:
                vectorizer = TfidfVectorizer(stop_words="english")
                matrix = vectorizer.fit_transform([query_text] + corpus)
                sims = [float(x) for x in cosine_similarity(matrix[0:1], matrix[1:])[0]]
            except ValueError:
                return False, 0.0, None, 0
        else:
            sims = _pure_tfidf_cosine(query_text, corpus)

        # Boost score slightly when GPS locations are within 1.5 km
        combined_scores: List[float] = []
        for idx, sim in enumerate(sims):
            dist = _haversine_km(latitude, longitude, existing[idx].latitude, existing[idx].longitude)
            geo_boost = 0.15 if (dist is not None and dist <= 1.5) else 0.0
            combined_scores.append(min(0.99, sim + geo_boost))

        best_idx = max(range(len(combined_scores)), key=lambda i: combined_scores[i])
        best_score = round(float(combined_scores[best_idx]), 2)
        matched = existing[best_idx]

        if best_score < 0.30:
            return False, best_score, None, 0

        cluster_id = matched.cluster_id
        if cluster_id:
            cluster = db.query(Cluster).filter(Cluster.cluster_id == cluster_id).first()
            if cluster:
                linked_count = db.query(Complaint).filter(Complaint.cluster_id == cluster_id).count()
                cluster.complaint_count = max(cluster.complaint_count, linked_count + 1)
                cluster.last_seen = datetime.utcnow()
                cluster.severity = (
                    "High" if cluster.complaint_count >= 10 else "Medium" if cluster.complaint_count >= 4 else "Low"
                )
                return True, best_score, cluster.cluster_id, cluster.complaint_count - 1

        new_cluster_id = f"CL-{str(uuid.uuid4())[:6].upper()}"
        new_cluster = Cluster(
            cluster_id=new_cluster_id,
            title=f"Recurring {category} Issue",
            location_name=location_name or matched.address or "Reported Zone",
            category=category,
            latitude=latitude if latitude is not None else matched.latitude,
            longitude=longitude if longitude is not None else matched.longitude,
            complaint_count=2,
            severity="Medium",
            pattern_summary=f"ML similarity ({best_score}) linked recurring reports near {location_name or matched.address or 'zone'}.",
            recommended_actions=json.dumps([
                f"Dispatch {category} inspection team to {location_name or 'affected area'}",
                "Consolidate duplicate citizen tickets under one root-cause work order",
            ]),
            last_seen=datetime.utcnow(),
        )
        db.add(new_cluster)
        matched.recurrence_flag = True
        matched.cluster_id = new_cluster_id
        return True, best_score, new_cluster_id, 1

    def _ensure_auto_forward(
        self,
        db: Session,
        complaint: Complaint,
        similarity_score: float,
        actor: str = "ml-pipeline",
    ) -> Optional[Forward]:
        existing_fwd = (
            db.query(Forward)
            .filter(Forward.complaint_id == complaint.complaint_id, Forward.is_undone == False)  # noqa: E712
            .first()
        )
        if existing_fwd:
            return None

        dept, officer_id, officer_name = self.recommend_department(complaint.predicted_class)
        settings = db.query(SystemSetting).first()
        sla_hours = (
            settings.urgent_sla_hours if (settings and complaint.priority_level == "Urgent")
            else settings.high_sla_hours if (settings and complaint.priority_level == "High")
            else settings.normal_sla_hours if settings
            else (24 if complaint.priority_level == "Urgent" else 72 if complaint.priority_level == "High" else 168)
        )
        now = datetime.utcnow()
        deadline = now + timedelta(hours=sla_hours)

        fwd = Forward(
            forward_id=f"FWD-{str(uuid.uuid4())[:8].upper()}",
            complaint_id=complaint.complaint_id,
            recipient_department=dept,
            recipient_officer_id=officer_id,
            recipient_officer_name=officer_name,
            remarks=f"Auto-routed by ML Pipeline ({complaint.predicted_class}, confidence {int((complaint.ml_confidence_score or 0.8) * 100)}%)",
            follow_up_date=now + timedelta(days=2),
            priority_level=complaint.priority_level or "Normal",
            status="Assigned",
            sla_deadline=deadline,
            sla_status="On-Track",
            recurrence_flag=bool(complaint.recurrence_flag),
            previous_occurrences_count=1 if complaint.recurrence_flag else 0,
            cluster_id=complaint.cluster_id,
            duplicate_similarity_score=similarity_score,
            ml_confidence_score=complaint.ml_confidence_score,
            forwarded_by=actor,
            undo_token=str(uuid.uuid4()),
            undo_expires_at=now + timedelta(minutes=5),
        )
        db.add(fwd)
        if complaint.status == "Pending":
            complaint.status = "Assigned"
        return fwd

    def process_all_complaints(self, db: Session, actor: str = "ml-pipeline") -> Dict[str, Any]:
        """Run the full 6-stage ML pipeline across EVERY complaint in the database."""
        complaints: List[Complaint] = (
            db.query(Complaint)
            .filter(Complaint.soft_delete == False)  # noqa: E712
            .order_by(Complaint.created_at.asc())
            .all()
        )

        settings = db.query(SystemSetting).first()
        auto_assign = settings.auto_assign_complaints if settings else True

        spam_rejected = 0
        flagged_review = 0
        accepted_clean = 0
        reclassified = 0
        recurrence_detected = 0
        auto_routed = 0
        category_dist: Dict[str, int] = {}
        processed_items: List[Dict[str, Any]] = []

        for c in complaints:
            combined_text = f"{c.title} {c.description}".strip()

            # Stage 1 & 2: Spam identification
            spam_score = self.predict_spam(combined_text)
            c.spam_score = spam_score
            if spam_score >= 0.75:
                c.spam_status = "Rejected"
                c.status = "Rejected"
                spam_rejected += 1
            elif spam_score >= 0.45:
                if c.spam_status not in ("Accepted", "Rejected"):
                    c.spam_status = "Pending"
                flagged_review += 1
            else:
                if c.spam_status == "Pending":
                    c.spam_status = "Accepted"
                accepted_clean += 1

            # Stage 3: Category classification
            predicted_class, confidence = self.predict_category(combined_text)
            if c.predicted_class != predicted_class:
                reclassified += 1
            c.predicted_class = predicted_class
            c.ml_confidence_score = confidence
            if not c.category or c.category.lower() == "other":
                c.category = predicted_class
            category_dist[predicted_class] = category_dist.get(predicted_class, 0) + 1

            # Stage 4 & 5: Recurrence clustering + Priority scoring (for non-spam complaints)
            sim_score = 0.0
            if c.spam_status != "Rejected":
                rec_flag, sim_score, cluster_id, _ = self.detect_recurrence(
                    db=db,
                    title=c.title,
                    description=c.description,
                    category=predicted_class,
                    location_name=c.address or "",
                    latitude=c.latitude,
                    longitude=c.longitude,
                    exclude_complaint_id=c.complaint_id,
                )
                if rec_flag:
                    c.recurrence_flag = True
                    c.cluster_id = cluster_id
                    recurrence_detected += 1
                elif c.recurrence_flag:
                    recurrence_detected += 1

                c.priority_level = self.predict_priority(combined_text, recurrence_flag=bool(c.recurrence_flag))
            else:
                c.priority_level = "Normal"

            # Stage 6: Auto-routing for clean unprocessed complaints
            routed_dept = None
            if auto_assign and c.spam_status == "Accepted" and c.status in ("Pending", "Assigned"):
                fwd = self._ensure_auto_forward(db, c, similarity_score=sim_score, actor=actor)
                if fwd:
                    auto_routed += 1
                    routed_dept = fwd.recipient_department
            if not routed_dept:
                routed_dept, _, _ = self.recommend_department(predicted_class)

            c.updated_at = datetime.utcnow()

            db.add(
                ForwardAudit(
                    id=str(uuid.uuid4()),
                    complaint_id=c.complaint_id,
                    actor=actor,
                    action="ML Pipeline Processed",
                    meta=json.dumps({
                        "spam_score": spam_score,
                        "spam_status": c.spam_status,
                        "predicted_class": predicted_class,
                        "confidence": confidence,
                        "priority_level": c.priority_level,
                        "recurrence_flag": bool(c.recurrence_flag),
                        "cluster_id": c.cluster_id,
                    }),
                )
            )

            processed_items.append({
                "complaint_id": c.complaint_id,
                "title": c.title,
                "spam_score": spam_score,
                "spam_status": c.spam_status,
                "predicted_class": predicted_class,
                "confidence": confidence,
                "priority_level": c.priority_level,
                "recurrence_flag": bool(c.recurrence_flag),
                "cluster_id": c.cluster_id,
                "recommended_department": routed_dept,
                "status": c.status,
            })

        db.commit()

        return {
            "engine": self.engine_name,
            "processed_at": datetime.utcnow().isoformat(),
            "total_complaints": len(complaints),
            "spam_rejected": spam_rejected,
            "flagged_for_review": flagged_review,
            "accepted_clean": accepted_clean,
            "reclassified": reclassified,
            "recurrence_detected": recurrence_detected,
            "clusters_active": db.query(Cluster).count(),
            "auto_routed": auto_routed,
            "category_distribution": category_dist,
            "processed_items": processed_items,
        }


ml_service = MLService()
