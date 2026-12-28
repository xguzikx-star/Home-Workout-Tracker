import re,numpy as np
from grupy import GR
DROP=re.compile(r"fascia|bursa|sheath of|sheaths|synovial|septum|platysma|temporoparietalis|\.g$|\.j$|\.[eo]\d?[lr]$|internal abdominal oblique|transversus abdominis|retinaculum|superficial transverse|tendinous arch|deltoid fascia|pyramidalis|investing|text|cruciform|suture|tooth|teeth|incisor|molar|canine|papillary|diaphragm|tarsus\.|trochlea|tendinous ring|pharyn|laryn|nodes|nuclei|leaflet|chamber|segment of eye|suspensory|region\.|vocal|aryten|cricothyr|palat|glossus|analis|coccygeus muscle|anal sph",re.I)
KEEPF=re.compile(r"thoracolumbar|tensor fasciae",re.I)
FACE='frontalis|occipitalis|epicranial|temporalis|masseter|nasalis|orbicularis|zygomaticus|corrugator|depressor|levator (anguli|labii|naso)|procerus|risorius|mentalis|bucinator'
def grp(n):
    l=n.lower()
    for g,p in GR:
        if re.search(p,l):return g
    return None
def wez(n,s):
    if s=='J':return bool(re.match(r'patellar ligament',n,re.I))
    if DROP.search(n) and not KEEPF.search(n):return False
    if s=='X':return bool(re.search('sclera|cornea|auric|helix|concha|tragus|lobule of aur|scapha|nail plate|crura of|cymba|cavity of concha|eminentia',n,re.I)) and 'groove' not in n.lower()
    return True
