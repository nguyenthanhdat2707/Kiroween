"""Build the 50-item test set with gold by construction. Writes llm_input.jsonl (no gold), gold.jsonl, mfs.json."""
import json, random, pathlib
import sys; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from candidates import candidates
H = pathlib.Path(__file__).parent
# (lemma, surface form in sentence, sentence, gold BCI-AV id) — senses fixed before any baseline/LLM run
ITEMS = [
 ("bank","bank","I need to go to the bank to deposit my paycheck before it closes.","12626"),
 ("bank","bank","We had a picnic on the grassy bank of the river and watched the boats.","12640"),
 ("bat","bat","He swung the bat and hit the baseball over the fence.","12635"),
 ("bat","bat","A bat flew out of the cave at dusk to hunt for insects.","12636"),
 ("light","light","Please turn on the light, it is too dark to read in here.","15208"),
 ("light","light","This suitcase is light enough for a child to carry.","25336"),
 ("spring","spring","The cherry trees bloom every spring after the long winter.","17241"),
 ("spring","spring","The villagers get their drinking water from a cool spring in the hills.","22631"),
 ("bark","bark","The bark of the old oak tree was rough and covered in moss.","22311"),
 ("bark","bark","Our dogs bark loudly whenever the mail carrier arrives.","24020"),
 ("match","match","She struck a match to light the candles on the cake.","15430"),
 ("match","match","We watched the football match on TV and our team won two to one.","28026"),
 ("right","right","Your answer to the math problem is right, well done.","13416"),
 ("right","right","At the next corner, turn right and the bakery is on your left side.","25604"),
 ("present","present","For her birthday I wrapped a present in red paper.","14437"),
 ("present","present","At present, the museum is closed for renovation.","16246"),
 ("fall","fall","In the fall the leaves turn orange and drop from the trees.","12598"),
 ("fall","fall","Hold the railing so you do not fall down the stairs.","14142"),
 ("plant","plant","The car company opened a new plant that employs two thousand workers.","14140"),
 ("plant","plant","Remember to water the plant on the windowsill twice a week.","16196"),
 ("date","date","She ate a sweet date from the palm tree with her tea.","13637"),
 ("date","date","Please write today's date at the top of the form.","29027"),
 ("kind","kind","The nurse was very kind to my grandmother and held her hand.","15149"),
 ("kind","kind","What kind of music do you like to listen to?","17961"),
 ("mean","mean","The older boys were mean to him and laughed at his shoes.","15439"),
 ("mean","mean","What does this word mean in English?","15440"),
 ("rock","rock","He picked up a smooth rock from the path and threw it into the lake.","17267"),
 ("rock","rock","My dad loves old rock and roll, especially loud guitar bands.","24736"),
 ("train","train","We took the train from the city to the coast and watched the fields go by.","17767"),
 ("train","train","Athletes train every morning to get ready for the race.","29221"),
 ("tie","tie","He wore a blue tie with his suit to the wedding.","17730"),
 ("tie","tie","Tie the boat to the post with a strong rope so it does not drift away.","24311"),
 ("pupil","pupil","Each pupil in the class must hand in homework on Friday.","17446"),
 ("pupil","pupil","The doctor shone a light in my eye and watched the pupil get smaller.","25928"),
 ("well","well","She plays the piano very well after years of practice.","14463"),
 ("well","well","The farmer pulled a bucket of water up from the deep well.","25824"),
 ("key","key","I lost the key to my front door and had to call my sister.","15144"),
 ("key","key","Press the enter key on the keyboard to send your message.","23553"),
 ("current","current","The current price of bread is higher than last year.","13624"),
 ("current","current","The swimmers were pulled out to sea by a strong current in the river mouth.","16677"),
 ("close","close","Please close the window, the rain is coming in.","13364"),
 ("close","close","The school is close to our house, so I walk there.","15697"),
 ("hard","hard","The exam was hard and many students did not finish it.","13676"),
 ("hard","hard","The bread was so old it was hard as a stone.","20530"),
 ("duck","duck","A duck and her ducklings swam across the pond.","12840"),
 ("duck","duck","For dinner the restaurant served roast duck with orange sauce.","13889"),
 ("line","line","Draw a straight line under the title with your ruler.","15214"),
 ("line","line","We stood in a long line outside the cinema to buy tickets.","23896"),
 ("mouse","mouse","The cat chased a little grey mouse into a hole in the wall.","15665"),
 ("mouse","mouse","Click the left button of the mouse to open the file.","23593"),
]
# WordNet 3.0 SemCor most-frequent sense, hand-mapped to the matching Bliss candidate (see REPORT; wordnet_mfs.py output)
MFS = {"bank":"12640","bat":"12636","light":"15208","spring":"17241","bark":"22311","match":"28026",
 "right":"27121","present":"16246","fall":"14142","plant":"14140","date":"29027","kind":"17961",
 "mean":"15440","rock":"17267","train":"17767","tie":"24311","pupil":"17446","well":"14463",
 "key":"15144","current":"13624","close":"15697","hard":"13676","duck":"12840","line":"23896","mouse":"15665"}
# date(1)/(2)/(3) are Y-M-D / D-M-Y / M-D-Y notations of one calendar-date concept: accept any
ACCEPT = {"29027": ["29027","29028","29029"]}
assert len(ITEMS) == 50 and len({i[0] for i in ITEMS}) == 25
random.seed(20261129); order = list(range(50)); random.shuffle(order)
inp, gold = [], []
for n, k in enumerate(order, 1):
    lemma, surf, sent, g = ITEMS[k]
    assert surf in sent.lower(), sent
    cands = candidates(lemma)
    ids = [c["bciAv"] for c in cands]
    assert g in ids, (lemma, g, ids); assert MFS[lemma] in ids, lemma
    assert len({ITEMS[j][3] for j in range(50) if ITEMS[j][0]==lemma}) == 2
    iid = f"q{n:02d}"
    inp.append({"id": iid, "sentence": sent, "target": surf,
                "candidates": [{"bci_av": c["bciAv"], "glosses": ", ".join(c["synonyms"]),
                                "derivation": c["derivation"], "pos_colour": c["pos"]} for c in cands]})
    gold.append({"id": iid, "lemma": lemma, "gold": g, "gold_accept": ACCEPT.get(g, [g]), "first_match": ids[0], "mfs": MFS[lemma],
                 "n_candidates": len(ids)})
with open(H/"llm_input.jsonl","w") as f:
    for r in inp: f.write(json.dumps(r, ensure_ascii=False)+"\n")
with open(H/"gold.jsonl","w") as f:
    for r in gold: f.write(json.dumps(r)+"\n")
print("wrote 50 items; mean candidates", sum(g["n_candidates"] for g in gold)/50)
