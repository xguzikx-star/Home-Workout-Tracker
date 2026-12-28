import re
# grupa w aplikacji -> wzorce nazw
GR=[('klatka','pectoralis major|clavicular head of pect|abdominal part of pect'),('barki','deltoid muscle'),('biceps','biceps brachii|brachialis muscle'),('triceps','triceps brachii'),
('przedramiona','extensor digitorum\\.|extensor carpi|flexor carpi|brachioradialis|anconeus|extensor digiti minimi\\.|palmaris longus|pronator teres|flexor digitorum superf|abductor pollicis longus|extensor pollicis'),
('brzuch','rectus abdominis|linea alba'),('skosne','external abdominal oblique'),('plecy','latissimus|trapezius muscle|teres major|teres minor|infraspinatus muscle|rhomboid major|thoracolumbar fascia'),
('posladki','gluteus maximus muscle|gluteus medius muscle'),('uda','rectus femoris|vastus l|vastus m|sartorius muscle|tensor fasciae'),('przywodziciele','adductor (magnus|longus)|gracilis|pectineus'),('dwuglowe','biceps femoris|semitendinosus|semimembranosus'),
('lydki','gastrocnemius|soleus|calcaneal tendon'),('piszczel','tibialis anterior|extensor digitorum longus|fibularis (longus|brevis)|extensor hallucis longus'),
('szyja','sternocleido|sternohyoid|omohyoid|splenius capitis|levator scapulae|scalenus medius'),('inne','serratus anterior|iliotibial tract|erector|longissimus thoracis|iliocostalis lumb')]
SKIP='bursa|sheath|septum|deltoid fascia|tendinous arch|colli|cervicis'
def grp(n):
    l=n.lower()
    if re.search(SKIP,l):return None
    for g,p in GR:
        if re.search(p,l):return g
