// Words the letter-to-sound rules get wrong, or that need a particular stress.
//
// Phonemes are ARPAbet with stress digits on vowels: 1 = main stress, 2 = secondary, none = weak.
// One line holds several entries separated by commas: "word PH ON EMES".

const parse = text => new Map(text.trim().split(/[,\n]+/).map(s => s.trim()).filter(Boolean).map(s => {
  const [word, ...ph] = s.split(/\s+/);
  return [word, ph];
}));

// Little grammatical words. They carry no main stress, so they're quick and get no pitch accent
// (unless a phrase contains nothing else; see text.js).
export const FUNCTION_WORDS = parse(`
a AX, an AE N, the DH AX, and AE N D, or AO R, but B AH T, nor N AO R, if IH F, as AE Z, than DH AE N, that DH AE2 T
of AX V, to T UW, in IH N, on AA N, at AE T, by B AY, for F AO R, from F R AH M, with W IH DH
into IH2 N T UW, onto AA2 N T UW, upon AX P AA2 N, per P ER
i AY2, me M IY, my M AY2, you Y UW, your Y AO R, he HH IY, him HH IH M, his HH IH Z, she SH IY, her HH ER
it IH T, its IH T S, we W IY, us AH S, our AW ER, they DH EY, them DH EH M, their DH EH R
am AE M, is IH Z, are AA R, was W AH Z, were W ER, be B IY, been B IH N
do D UW, does D AH Z, did D IH D, has HH AE Z, have HH AE V, had HH AE D
can K AE N, could K UH D, would W UH D, should SH UH D, will W IH L, shall SH AE L, may M EY2, might M AY2 T, must M AH S T
i'm AY2 M, i'll AY2 L, i've AY2 V, i'd AY2 D, you're Y AO R, you'll Y UW L, you've Y UW V, he's HH IY Z, he'll HH IY L
she's SH IY Z, she'll SH IY L, it's IH T S, it'll IH T AX L, we're W IY R, we'll W IY L, we've W IY V
they're DH EH R, they'll DH EY L, they've DH EY V, there's DH EH R Z, that's DH AE2 T S, there DH EH2 R
some S AH M, who HH UW2, which W IH2 CH, when W EH2 N
`);

export const EXCEPTIONS = parse(`
about AX B AW1 T, above AX B AH1 V, across AX K R AO1 S, again AX G EH1 N, against AX G EH1 N S T, ago AX G OW1
ahead AX HH EH1 D, alive AX L AY1 V, allow AX L AW1, alone AX L OW1 N, along AX L AO1 NG, aloud AX L AW1 D, already AO L R EH1 D IY
also AO1 L S OW, although AO L DH OW1, always AO1 L W EY Z, amount AX M AW1 N T, among AX M AH1 NG, agree AX G R IY1, away AX W EY1
afraid AX F R EY1 D, able EY1 B AX L, access AE1 K S EH2 S, accent AE1 K S EH2 N T, act AE1 K T, actually AE1 K CH UW AX L IY
after AE1 F T ER, all AO1 L, almost AO1 L M OW2 S T, animal AE1 N AX M AX L, another AX N AH1 DH ER, answer AE1 N S ER, any EH1 N IY
anybody EH1 N IY B AA2 D IY, anyone EH1 N IY W AH2 N, anything EH1 N IY TH IH2 NG, anyway EH1 N IY W EY2, anywhere EH1 N IY W EH2 R
apple AE1 P AX L, april EY1 P R AX L, area EH1 R IY AX, aren't AA1 R AX N T, army AA1 R M IY, aunt AE1 N T, august AO1 G AX S T, australia AO S T R EY1 L Y AX
audio AO1 D IY OW, auto AO1 T OW, automatic AO2 T AX M AE1 T IH K, automated AO1 T AX M EY2 T IH D, baby B EY1 B IY, banana B AX N AE1 N AX
bear B EH1 R, beard B IH1 R D, beautiful B Y UW1 T IH F AX L, beauty B Y UW1 T IY, because B IH K AH1 Z, become B IH K AH1 M, before B IH F AO1 R
begin B IH G IH1 N, began B IH G AE1 N, behind B IH HH AY1 N D, being B IY1 IH NG, believe B IH L IY1 V, below B IH L OW1, beside B IH S AY1 D
better B EH1 T ER, between B IH T W IY1 N, beyond B IY AA1 N D, blood B L AH1 D, body B AA1 D IY, both B OW1 TH, bought B AO1 T, bowl B OW1 L
bread B R EH1 D, break B R EY1 K, breath B R EH1 TH, breathe B R IY1 DH, bring B R IH1 NG, broad B R AO1 D, brother B R AH1 DH ER, brought B R AO1 T
build B IH1 L D, built B IH1 L T, bury B EH1 R IY, business B IH1 Z N AX S, busy B IH1 Z IY, buy B AY1, bye B AY1
calendar K AE1 L AX N D ER, calm K AA1 M, came K EY1 M, camera K AE1 M R AX, can't K AE1 N T, canada K AE1 N AX D AX, capital K AE1 P AX T AX L
cat K AE1 T, caught K AO1 T, chair CH EH1 R, chance CH AE1 N S, change CH EY1 N JH, character K EH1 R AX K T ER, chemical K EH1 M IH K AX L
chicago SH AX K AA1 G OW, chocolate CH AA1 K L AX T, child CH AY1 L D, children CH IH1 L D R AX N, china CH AY1 N AX
chloe K L OW1 IY, choir K W AY1 ER, choose CH UW1 Z, christmas K R IH1 S M AX S, circuit S ER1 K AX T, city S IH1 T IY, climb K L AY1 M, clothes K L OW1 Z
coffee K AO1 F IY, color K AH1 L ER, colour K AH1 L ER, comb K OW1 M, come K AH1 M, comes K AH1 M Z, coming K AH1 M IH NG
comfortable K AH1 M F T ER B AX L, comment K AA1 M EH N T, committee K AX M IH1 T IY, common K AA1 M AX N, company K AH1 M P AX N IY
computer K AX M P Y UW1 T ER, concert K AA1 N S ER T, contact K AA1 N T AE2 K T, content K AA1 N T EH N T, contrast K AA1 N T R AE2 S T, control K AX N T R OW1 L
copy K AA1 P IY, cost K AO1 S T, couldn't K UH1 D AX N T, country K AH1 N T R IY, couple K AH1 P AX L, courage K ER1 IH JH, course K AO1 R S
cousin K AH1 Z AX N, cover K AH1 V ER, create K R IY EY1 T, creature K R IY1 CH ER, crystal K R IH1 S T AX L, cupboard K AH1 B ER D, cute K Y UW1 T
danger D EY1 N JH ER, data D EY1 T AX, daughter D AO1 T ER, dead D EH1 D, debt D EH1 T, december D IH S EH1 M B ER, decide D IH S AY1 D
design D IH Z AY1 N, desk D EH1 S K, desert D EH1 Z ER T, develop D IH V EH1 L AX P, device D IH V AY1 S, didn't D IH1 D AX N T, different D IH1 F R AX N T, digital D IH1 JH AX T AX L
dinner D IH1 N ER, distance D IH1 S T AX N S, doctor D AA1 K T ER, doesn't D AH1 Z AX N T, dog D AO1 G, dollar D AA1 L ER, done D AH1 N, don't D OW1 N T, door D AO1 R
double D AH1 B AX L, doubt D AW1 T, dozen D AH1 Z AX N, during D UH1 R IH NG, early ER1 L IY, earth ER1 TH, easy IY1 Z IY, echo EH1 K OW, education EH2 JH AX K EY1 SH AX N
edit EH1 D IH T, either IY1 DH ER, electric IH L EH1 K T R IH K, electronic IH L EH2 K T R AA1 N IH K, elephant EH1 L AX F AX N T, else EH1 L S, emulator EH1 M Y AX L EY2 T ER
energy EH1 N ER JH IY, engine EH1 N JH AX N, engineer EH2 N JH AX N IH1 R, english IH1 NG G L IH SH, enough IH N AH1 F, entire EH N T AY1 ER, error EH1 R ER
especially IH S P EH1 SH AX L IY, europe Y UH1 R AX P, even IY1 V AX N, evening IY1 V N IH NG, ever EH1 V ER, every EH1 V R IY, everybody EH1 V R IY B AA2 D IY, everyone EH1 V R IY W AH2 N
everything EH1 V R IY TH IH2 NG, everywhere EH1 V R IY W EH2 R, evil IY1 V AX L, exact IH G Z AE1 K T, exactly IH G Z AE1 K T L IY, exam IH G Z AE1 M, example IH G Z AE1 M P AX L, except IH K S EH1 P T, exit EH1 G Z IH T, experience IH K S P IH1 R IY AX N S
eye AY1, eyes AY1 Z, face F EY1 S, fact F AE1 K T, family F AE1 M L IY, famous F EY1 M AX S, father F AA1 DH ER, favorite F EY1 V R AX T, february F EH1 B R UW EH2 R IY
few F Y UW1, field F IY1 L D, fierce F IH1 R S, figure F IH1 G Y ER, final F AY1 N AX L, find F AY1 N D, finger F IH1 NG G ER, finish F IH1 N IH SH, fire F AY1 ER, first F ER1 S T, floor F L AO1 R, flood F L AH1 D
follow F AA1 L OW, food F UW1 D, forest F AO1 R AX S T, forever F ER EH1 V ER, forget F ER G EH1 T, form F AO1 R M, forty F AO1 R T IY, forward F AO1 R W ER D, four F AO1 R, fourteen F AO2 R T IY1 N, fourth F AO1 R TH
friday F R AY1 D EY2, friend F R EH1 N D, front F R AH1 N T, full F UH1 L, future F Y UW1 CH ER, garage G ER AA1 ZH, gentle JH EH1 N T AX L, get G EH1 T, ghost G OW1 S T, giant JH AY1 AX N T
girl G ER1 L, give G IH1 V, glove G L AH1 V, gone G AO1 N, good G UH1 D, goodbye G UH2 D B AY1, government G AH1 V ER N M AX N T, great G R EY1 T, ground G R AW1 N D, group G R UW1 P, guard G AA1 R D, guess G EH1 S
guide G AY1 D, guitar G IH T AA1 R, half HH AE1 F, hadn't HH AE1 D AX N T, hasn't HH AE1 Z AX N T, haven't HH AE1 V AX N T, happen HH AE1 P AX N, happy HH AE1 P IY, head HH EH1 D, hear HH IH1 R, heard HH ER1 D, heart HH AA1 R T
heavy HH EH1 V IY, height HH AY1 T, hello HH AX L OW1, here HH IH1 R, here's HH IH1 R Z, history HH IH1 S T ER IY, hold HH OW1 L D, holiday HH AA1 L AX D EY2, honest AA1 N AX S T, hotel HH OW T EH1 L, hour AW1 ER
house HH AW1 S, human HH Y UW1 M AX N, hundred HH AH1 N D R AX D, idea AY D IY1 AX, image IH1 M IH JH, imagine IH M AE1 JH AX N, important IH M P AO1 R T AX N T, impossible IH M P AA1 S AX B AX L, inside IH N S AY1 D
instead IH N S T EH1 D, interest IH1 N T R AX S T, internet IH1 N T ER N EH2 T, iron AY1 ER N, island AY1 L AX N D, isn't IH1 Z AX N T, january JH AE1 N Y UW EH2 R IY, japan JH AX P AE1 N, john JH AA1 N, join JH OY1 N, july JH UH L AY1
just JH AH1 S T, key K IY1, kind K AY1 N D, knew N UW1, know N OW1, known N OW1 N, knowledge N AA1 L IH JH, language L AE1 NG G W IH JH, large L AA1 R JH, later L EY1 T ER, laugh L AE1 F, laine L EY1 N
learn L ER1 N, leave L IY1 V, letter L EH1 T ER, level L EH1 V AX L, library L AY1 B R EH2 R IY, linear L IH1 N IY ER, lion L AY1 AX N, listen L IH1 S AX N, little L IH1 T AX L, live L IH1 V, lives L IH1 V Z, living L IH1 V IH NG, london L AH1 N D AX N, lose L UW1 Z, lost L AO1 S T
love L AH1 V, lovely L AH1 V L IY, machine M AX SH IY1 N, macintosh M AE1 K IH N T AA2 SH, macintalk M AE1 K IH N T AO2 K, magic M AE1 JH IH K, many M EH1 N IY, mari M AA1 R IY, market M AA1 R K AX T, material M AX T IH1 R IY AX L, maybe M EY1 B IY
measure M EH1 ZH ER, mechanism M EH1 K AX N IH2 Z AX M, medicine M EH1 D AX S AX N, memory M EH1 M ER IY, message M EH1 S IH JH, metal M EH1 T AX L, middle M IH1 D AX L, million M IH1 L Y AX N, billion B IH1 L Y AX N, trillion T R IH1 L Y AX N
minute M IH1 N AX T, modern M AA1 D ER N, moment M OW1 M AX N T, monday M AH1 N D EY2, money M AH1 N IY, monkey M AH1 NG K IY, month M AH1 N TH, more M AO1 R, morning M AO1 R N IH NG, most M OW1 S T, mother M AH1 DH ER, mountain M AW1 N T AX N
move M UW1 V, movie M UW1 V IY, much M AH1 CH, music M Y UW1 Z IH K, musical M Y UW1 Z IH K AX L, natural N AE1 CH ER AX L, nature N EY1 CH ER, neither N IY1 DH ER, never N EH1 V ER, new N UW1, news N UW1 Z, nice N AY1 S, nobody N OW1 B AA2 D IY, none N AH1 N
nose N OW1 Z, not N AA1 T, nothing N AH1 TH IH NG, november N OW V EH1 M B ER, now N AW1, number N AH1 M B ER, object AA1 B JH EH K T, ocean OW1 SH AX N, october AA K T OW1 B ER, off AO1 F, office AO1 F AX S, often AO1 F AX N, oh OW1, ok OW2 K EY1, okay OW2 K EY1, old OW1 L D
once W AH1 N S, one W AH1 N, one's W AH1 N Z, only OW1 N L IY, open OW1 P AX N, orange AO1 R AX N JH, other AH1 DH ER, others AH1 DH ER Z, out AW1 T, outside AW T S AY1 D, over OW1 V ER, own OW1 N, paper P EY1 P ER, parent P EH1 R AX N T, pass P AE1 S, people P IY1 P AX L, perhaps P ER HH AE1 P S
person P ER1 S AX N, phone F OW1 N, phoneme F OW1 N IY2 M, piano P IY AE1 N OW, picture P IH1 K CH ER, piece P IY1 S, planet P L AE1 N AX T, please P L IY1 Z, police P AX L IY1 S, poor P UH1 R, popular P AA1 P Y AX L ER, possible P AA1 S AX B AX L, present P R EH1 Z AX N T
president P R EH1 Z AX D AX N T, pretty P R IH1 T IY, private P R AY1 V AX T, probably P R AA1 B AX B L IY, problem P R AA1 B L AX M, process P R AA1 S EH2 S, produce P R AX D UW1 S, product P R AA1 D AX K T, program P R OW1 G R AE2 M, project P R AA1 JH EH K T, pronounce P R AX N AW1 N S, public P AH1 B L IH K
pull P UH1 L, push P UH1 SH, put P UH1 T, quarter K W AO1 R T ER, question K W EH1 S CH AX N, quiet K W AY1 AX T, quite K W AY1 T, rabbit R AE1 B AX T, radio R EY1 D IY OW2, rather R AE1 DH ER, ready R EH1 D IY, real R IY1 L, really R IY1 L IY, reason R IY1 Z AX N, record R EH1 K ER D
remember R IH M EH1 M B ER, report R IH P AO1 R T, resonator R EH1 Z AX N EY2 T ER, river R IH1 V ER, robot R OW1 B AA2 T, roll R OW1 L, said S EH1 D, samples S AE1 M P AX L Z, sample S AE1 M P AX L, san S AE1 N, saturday S AE1 T ER D EY2, says S EH1 Z, school S K UW1 L, science S AY1 AX N S, sea S IY1, search S ER1 CH
second S EH1 K AX N D, secret S IY1 K R AX T, secretary S EH1 K R AX T EH2 R IY, september S EH P T EH1 M B ER, serious S IH1 R IY AX S, seven S EH1 V AX N, seventh S EH1 V AX N TH, several S EH1 V R AX L, shoe SH UW1, shoes SH UW1 Z, short SH AO1 R T, shoulder SH OW1 L D ER, show SH OW1, sign S AY1 N, signal S IH1 G N AX L, silent S AY1 L AX N T, similar S IH1 M AX L ER, simple S IH1 M P AX L
since S IH1 N S, sing S IH1 NG, single S IH1 NG G AX L, sister S IH1 S T ER, slow S L OW1, small S M AO1 L, social S OW1 SH AX L, society S AX S AY1 AX T IY, soft S AO1 F T, software S AO1 F T W EH2 R, soldier S OW1 L JH ER, someone S AH1 M W AH2 N, something S AH1 M TH IH NG, sometimes S AH1 M T AY2 M Z, somewhere S AH1 M W EH2 R, son S AH1 N, soon S UW1 N, sorry S AA1 R IY
sound S AW1 N D, soup S UW1 P, source S AO1 R S, south S AW1 TH, special S P EH1 SH AX L, spread S P R EH1 D, squirrel S K W ER1 AX L, steak S T EY1 K, stomach S T AH1 M AX K, story S T AO1 R IY, strange S T R EY1 N JH, student S T UW1 D AX N T, study S T AH1 D IY, subject S AH1 B JH EH K T, such S AH1 CH, sugar SH UH1 G ER, sunday S AH1 N D EY2, sure SH UH1 R, surprise S ER P R AY1 Z
sword S AO1 R D, syllable S IH1 L AX B AX L, symbol S IH1 M B AX L, synthesis S IH1 N TH AX S AX S, synthesize S IH1 N TH AX S AY2 Z, synthesizer S IH1 N TH AX S AY2 Z ER, system S IH1 S T AX M, table T EY1 B AX L, talk T AO1 K, teacher T IY1 CH ER, technology T EH K N AA1 L AX JH IY, telephone T EH1 L AX F OW2 N, television T EH1 L AX V IH2 ZH AX N, temperature T EH1 M P R AX CH ER, test T EH1 S T, thank TH AE1 NG K, thanks TH AE1 NG K S
then DH EH1 N, these DH IY1 Z, thing TH IH1 NG, this DH IH1 S, those DH OW1 Z, though DH OW1, thought TH AO1 T, thousand TH AW1 Z AX N D, threw TH R UW1, through TH R UW1, thursday TH ER1 Z D EY2, thus DH AH1 S, tired T AY1 ER D, title T AY1 T AX L, today T AX D EY1, together T AX G EH1 DH ER, tomato T AX M EY1 T OW, tomorrow T AX M AA1 R OW, tongue T AH1 NG, tonight T AX N AY1 T, too T UW1, top T AA1 P, total T OW1 T AX L, touch T AH1 CH, toward T AO1 R D, towards T AO1 R D Z
travel T R AE1 V AX L, treasure T R EH1 ZH ER, trouble T R AH1 B AX L, tuesday T UW1 Z D EY2, twelve T W EH1 L V, twelfth T W EH1 L F TH, two T UW1, type T AY1 P, uncle AH1 NG K AX L, under AH1 N D ER, understand AH2 N D ER S T AE1 N D, united Y UW N AY1 T IH D, university Y UW2 N AX V ER1 S AX T IY, until AH N T IH1 L, use Y UW1 Z, used Y UW1 Z D, usual Y UW1 ZH UW AX L, usually Y UW1 ZH UW AX L IY
value V AE1 L Y UW, vegetable V EH1 JH T AX B AX L, very V EH1 R IY, video V IH1 D IY OW2, view V Y UW1, village V IH1 L IH JH, visit V IH1 Z AX T, voice V OY1 S, vowel V AW1 AX L, walk W AO1 K, want W AA1 N T, war W AO1 R, warm W AO1 R M, wash W AA1 SH, wasn't W AH1 Z AX N T, watch W AA1 CH, water W AO1 T ER, wear W EH1 R, weather W EH1 DH ER, wednesday W EH1 N Z D EY2, weird W IH1 R D, welcome W EH1 L K AX M
weren't W ER1 AX N T, what W AH1 T, what's W AH1 T S, where W EH1 R, where's W EH1 R Z, while W AY1 L, white W AY1 T, whole HH OW1 L, who's HH UW1 Z, whose HH UW1 Z, why W AY1, wild W AY1 L D, wind W IH1 N D, window W IH1 N D OW, winter W IH1 N T ER, without W IH DH AW1 T, wolf W UH1 L F, woman W UH1 M AX N, women W IH1 M AX N, won W AH1 N, won't W OW1 N T, wonder W AH1 N D ER, wonderful W AH1 N D ER F AX L
wood W UH1 D, word W ER1 D, work W ER1 K, world W ER1 L D, worry W ER1 IY, wouldn't W UH1 D AX N T, shouldn't SH UH1 D AX N T, write R AY1 T, written R IH1 T AX N, wrong R AO1 NG, year Y IH1 R, yellow Y EH1 L OW, yes Y EH1 S, yesterday Y EH1 S T ER D EY2, yet Y EH1 T, young Y AH1 NG, zero Z IH1 R OW
eleven IH L EH1 V AX N, eight EY1 T, eighth EY1 T TH, eighteen EY2 T IY1 N, eighty EY1 T IY, fifth F IH1 F TH, ninth N AY1 N TH, third TH ER1 D, nineteen N AY2 N T IY1 N, ninety N AY1 N T IY, thirteen TH ER2 T IY1 N, thirty TH ER1 T IY, fifteen F IH2 F T IY1 N, fifty F IH1 F T IY, sixteen S IH2 K S T IY1 N, seventeen S EH2 V AX N T IY1 N, seventy S EH1 V AX N T IY, twenty T W EH1 N T IY
point P OY1 N T, percent P ER S EH1 N T, mister M IH1 S T ER, missus M IH1 S AX Z, miz M IH1 Z, saint S EY1 N T, et EH1 T, cetera S EH1 T ER AX, versus V ER1 S AX S, degrees D IH G R IY1 Z, plus P L AH1 S, equals IY1 K W AX L Z, minus M AY1 N AX S
fox F AA1 K S, lazy L EY1 Z IY, quick K W IH1 K, brown B R AW1 N, jumps JH AH1 M P S, seashells S IY1 SH EH2 L Z, seashore S IY1 SH AO2 R, shells SH EH1 L Z, sells S EH1 L Z
pleasure P L EH1 ZH ER, breakfast B R EH1 K F AX S T, perfect P ER1 F AX K T, proud P R AW1 D, introduce IH2 N T R AX D UW1 S, hi HH AY1, ha HH AA1, yeah Y AE1, bass B EY1 S, ball B AO1 L, call K AO1 L, tall T AO1 L, wall W AO1 L, fall F AO1 L, small S M AO1 L, hall HH AO1 L
lie L AY1, die D AY1, tie T AY1, pie P AY1, lying L AY1 IH NG, dying D AY1 IH NG, see S IY1, seen S IY1 N, goes G OW1 Z, going G OW1 IH NG, lead L IY1 D, read R IY1 D, steady S T EH1 D IY, meant M EH1 N T, dream D R IY1 M, death D EH1 TH, health HH EH1 L TH, wealth W EH1 L TH, instrument IH1 N S T R AX M AX N T
love's L AH1 V Z, lucky L AH1 K IY, truth T R UW1 TH, book B UH1 K, foot F UH1 T, room R UW1 M, blue B L UW1, true T R UW1, rule R UW1 L, rules R UW1 L Z, june JH UW1 N, flute F L UW1 T, suit S UW1 T, fruit F R UW1 T, juice JH UW1 S, build B IH1 L D, period P IH1 R IY AX D
excite IH K S AY1 T, invite IH N V AY1 T, discover D IH S K AH1 V ER, recover R IH K AH1 V ER, invent IH N V EH1 N T, prevent P R IH V EH1 N T, event IH V EH1 N T, photograph F OW1 T AX G R AE2 F, umbrella AX M B R EH1 L AX, giraffe JH ER AE1 F
tiger T AY1 G ER, galaxy G AE1 L AX K S IY, universe Y UW1 N AX V ER S, astronaut AE1 S T R AX N AO2 T, jupiter JH UW1 P AX T ER, neptune N EH1 P T UW2 N, violet V AY1 AX L AX T, triangle T R AY1 AE2 NG G AX L, rectangle R EH1 K T AE2 NG G AX L, windy W IH1 N D IY
pixel P IH1 K S AX L, processor P R AA1 S EH2 S ER, assembly AX S EH1 M B L IY, routine R UW T IY1 N, submarine S AH1 B M ER IY2 N, magazine M AE1 G AX Z IY2 N, museum M Y UW Z IY1 AX M, theater TH IY1 AX T ER, bicycle B AY1 S IH K AX L, motorcycle M OW1 T ER S AY2 K AX L
automobile AO1 T AX M AX B IY2 L, helicopter HH EH1 L AX K AA2 P T ER, hamburger HH AE1 M B ER G ER, pizza P IY1 T S AX, spaghetti S P AX G EH1 T IY, onion AH1 N Y AX N, valley V AE1 L IY, alley AE1 L IY, lettuce L EH1 T AX S, strawberry S T R AO1 B EH2 R IY, berry B EH1 R IY
ancient EY1 N SH AX N T, literature L IH1 T ER AX CH ER, orchestra AO1 R K AX S T R AX, violin V AY2 AX L IH1 N, monotone M AA1 N AX T OW2 N, rhythm R IH1 DH AX M, arrive ER AY1 V, arrival ER AY1 V AX L, cough K AO1 F, plough P L AW1, laughter L AE1 F T ER, fricative F R IH1 K AX T IH V
frequency F R IY1 K W AX N S IY, frequent F R IY1 K W AX N T, native N EY1 T IH V, debug D IY B AH1 G, national N AE1 SH AX N AX L, relative R EH1 L AX T IH V, creative K R IY EY1 T IH V, restaurant R EH1 S T R AA2 N T, sandwich S AE1 N D W IH CH, employee EH M P L OY1 IY
lower L OW1 ER, mower M OW1 ER, intelligence IH N T EH1 L AX JH AX N S, intelligent IH N T EH1 L AX JH AX N T, pioneer P AY2 AX N IH1 R, volunteer V AA2 L AX N T IH1 R, destroy D IH S T R OY1, interested IH1 N T R AX S T IH D, hungry HH AH1 NG G R IY, gigantic JH AY G AE1 N T IH K
buses B AH1 S AX Z, captain K AE1 P T AX N, curtain K ER1 T AX N, bargain B AA1 R G AX N, fountain F AW1 N T AX N, palace P AE1 L AX S, necklace N EH1 K L AX S, salmon S AE1 M AX N, cushion K UH1 SH AX N, smoky S M OW1 K IY, ton T AH1 N, advice AX D V AY1 S, adult AX D AH1 L T, alphabet AE1 L F AX B EH2 T, ambulance AE1 M B Y AX L AX N S, anniversary AE2 N AX V ER1 S ER IY, apartment AX P AA1 R T M AX N T, apply AX P L AY1, argument AA1 R G Y AX M AX N T, century S EH1 N CH ER IY, climate K L AY1 M AX T, combine K AX M B AY1 N
crowd K R AW1 D, customer K AH1 S T AX M ER, decorate D EH1 K ER EY2 T, dinosaur D AY1 N AX S AO2 R, feather F EH1 DH ER, leather L EH1 DH ER, fever F IY1 V ER, fortune F AO1 R CH AX N, horizon HH ER AY1 Z AX N, increase IH N K R IY1 S, industry IH1 N D AX S T R IY, insect IH1 N S EH2 K T, limit L IH1 M AX T
miracle M IH1 R AX K AX L, mirror M IH1 R ER, occasion AX K EY1 ZH AX N, opinion AX P IH1 N Y AX N, paragraph P AE1 R AX G R AE2 F, particular P ER T IH1 K Y AX L ER, pilot P AY1 L AX T, pleasant P L EH1 Z AX N T, professor P R AX F EH1 S ER, promise P R AA1 M AX S, punish P AH1 N IH SH, quality K W AA1 L AX T IY, recent R IY1 S AX N T
recognize R EH1 K AX G N AY2 Z, religion R IH L IH1 JH AX N, rescue R EH1 S K Y UW, success S AX K S EH1 S, surface S ER1 F AX S, sweater S W EH1 T ER, tobacco T AX B AE1 K OW, vacuum V AE1 K Y UW M, vehicle V IY1 AX K AX L, violence V AY1 AX L AX N S, scissors S IH1 Z ER Z, fashion F AE1 SH AX N, separate S EH1 P R AX T
`);

// Letter names, for spelling things out.
export const LETTERS = parse(`
a EY1, b B IY1, c S IY1, d D IY1, e IY1, f EH1 F, g JH IY1, h EY1 CH, i AY1, j JH EY1, k K EY1, l EH1 L, m EH1 M
n EH1 N, o OW1, p P IY1, q K Y UW1, r AA1 R, s EH1 S, t T IY1, u Y UW1, v V IY1, w D AH1 B AX L Y UW, x EH1 K S, y W AY1, z Z IY1
`);

// All-capital abbreviations that contain a vowel but are still spelled out.
// (Ones without a vowel, such as "NRL", are always spelled.)
export const SPELLED = new Set('USA US UK EU IBM AI TV UFO CIA FBI CPU GPU API URL USB IQ ID IP AM PM AD CEO DIY FAQ IO OS UI'.split(' '));

export const ABBREVIATIONS = {
  'mr.': 'mister', 'mrs.': 'missus', 'ms.': 'miz', 'dr.': 'doctor', 'st.': 'saint', 'vs.': 'versus',
  'etc.': 'et cetera', 'e.g.': 'for example', 'i.e.': 'that is',
};
