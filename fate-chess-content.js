function createFateChessContent(catalog,lore,kits,costOf) {
 const effectLabels = {
  hp:['최대 HP','%'], attack:['공격','%'], magic:['마공','%'], armor:['방어',''], resist:['마방',''],
  speed:['공격 속도','%'], mana:['시작 마력',''], crit:['치명타 확률','%'], drain:['피해 흡혈','%'],
  range:['사거리','칸'], penetration:['방어 관통','%'], power:['보구 위력','%'],
  shield:['개막 보호막','% 최대 HP'], teamShield:['아군 개막 보호막','% 최대 HP'], teamMana:['아군 시작 마력',''],
  wrath:['아군이 쓰러질 때 추가 마력',''], chain:['보구 뒤 추가 타격','% 마공'],
  echo:['보구 발동 시 가장 약한 아군 회복','% 최대 HP'], cleave:['평타의 인접 피해','%'],
  shred:['타격 대상 방어·마방 저하',''], thorn:['평타 반격','% 받은 피해'], rage:['HP 절반 이하 공격 속도','%'],
  rush:['개막 돌진','칸'], flank:['후열 침투',''], revive:['첫 치명상에서 버티는 HP','% 최대 HP'],
  freeze:['첫 보구의 행동 정지','초'], flurry:['세 번째 평타 추가 피해','%'],
  focus:['처음 공격한 적에게 추가 피해','%'], restore:['첫 위기에서 회복','% 최대 HP'],
  guard:['첫 위기에서 보호막','% 최대 HP'], breakShield:['보구로 보호막 제거',''], burn:['보구 대상 회복 감소','%'],
  hunter:['HP 35% 이하의 적에게 추가 피해','%'], pulse:['첫 보구 뒤 자신의 마력',''],
 };
 const withoutValue = new Set(['flank','breakShield']);
 const describe = mods => Object.entries(mods).filter(([,value]) => value).map(([key,value]) => {
  const [label,suffix] = effectLabels[key];
  return withoutValue.has(key) ? label : `${label} +${value}${suffix}`;
 }).join(' · ');
 const trait = (label,icon,color,steps,mods,story) => ({label,icon:icon+'\uFE0E',color,steps,mods,story});
 const bonds = {
  roundTable:trait('원탁의 기사','♜','#e9cc8a',[2,4,6],[{shield:10,armor:7,attack:4},{shield:17,armor:13,attack:7},{shield:25,armor:18,echo:4,attack:10}],'아서 왕을 중심으로 모였던 브리튼 기사단.'),
  orleans:trait('오를레앙','⚜','#96d9ea',[3,5,7],[{teamShield:4,hp:5},{teamShield:6,hp:9,echo:4},{teamShield:10,hp:15,echo:7}],'백년전쟁 특이점에서 만난 동료와 용의 마녀의 군세.'),
  olympus:trait('올림포스','✷','#f3b687',[2,4,6],[{hp:8,crit:8},{hp:15,crit:14,flurry:27},{hp:19,crit:22,flurry:40}],'그리스 신화와 올림포스의 영령.'),
  argo:trait('아르고호','⟡','#86e5d6',[2,4,6],[{speed:10,echo:4},{speed:17,echo:7},{speed:25,echo:10,teamMana:10}],'아르고호의 항해와 인연이 있는 영기.'),
  uruk:trait('우루크','✹','#f0ba69',[2,3,5],[{mana:14,chain:28},{mana:21,chain:47},{mana:29,chain:75,power:13}],'수메르와 바빌로니아의 영령, 그리고 우루크를 지킨 인연.'),
  ulster:trait('얼스터 전승','✛','#93d3a1',[2,4,6],[{penetration:8,rage:10},{penetration:15,rage:17,revive:6},{penetration:21,rage:23,revive:11}],'쿠 훌린, 메이브, 퍼거스와 그 전승의 영령.'),
  celtic:trait('켈트의 맹세','❋','#add89b',[2,4],[{resist:10,restore:7,attack:8},{resist:17,restore:13,attack:15,echo:5}],'얼스터 밖의 켈트 신화와 피오나의 영령.'),
  heian:trait('헤이안경','◇','#c2a8ff',[2,4,6],[{mana:13,magic:8},{mana:22,magic:15,chain:38},{mana:32,magic:22,chain:60}],'헤이안 시대의 장수, 음양사와 귀신.'),
  bakumatsu:trait('막말 구다구다','✿','#ffb0b7',[2,4,6],[{speed:11,focus:11},{speed:17,focus:21,flurry:22},{speed:25,focus:32,flurry:34}],'신선조와 구다구다의 막말·전국 영령.'),
  divineIndia:trait('인도의 서사시','☀','#f5bc71',[2,3,5],[{power:9,mana:19,shield:6},{power:17,mana:30,chain:27,shield:11},{power:24,mana:38,chain:43,shield:16}],'마하바라타, 라마야나 등 인도의 신화.'),
  rome:trait('로마','❖','#f9a394',[2,4,6],[{hp:9,armor:9},{hp:16,armor:16,teamShield:6},{hp:25,armor:23,teamShield:10}],'로마와 그 제국을 대표하는 영령.'),
  nile:trait('나일의 왕좌','☥','#ffdc8f',[2,3,5],[{resist:10,mana:11,magic:8},{resist:16,mana:18,magic:15,shield:9},{resist:22,mana:24,magic:23,shield:17}],'이집트 신화와 나일의 왕조.'),
  nordic:trait('발할라','ᛟ','#b5d8ff',[2,4,6],[{armor:8,wrath:8},{armor:13,wrath:13,revive:7},{armor:19,wrath:17,revive:10}],'북유럽 신화와 발키리의 영기.'),
  threeKings:trait('삼국의 책략','策','#8bdfd4',[2,3,5],[{shred:6,mana:10},{shred:10,mana:17,teamMana:5},{shred:15,mana:25,teamMana:11}],'삼국지의 이름을 지닌 군주와 무장, 책사.'),
  china:trait('중화 전승','龍','#9fdeb4',[2,4,6],[{magic:9,resist:9},{magic:15,resist:16,restore:9},{magic:23,resist:24,restore:16}],'중국의 역사와 전설을 바탕으로 한 영기.'),
  palms:trait('사막의 전승','☾','#dcbb9c',[2,3,5],[{penetration:9,focus:12,mana:9},{penetration:16,focus:19,hunter:13,mana:15},{penetration:22,focus:25,hunter:19,mana:20}],'아라비아, 페르시아와 그 인접 지역의 역사·설화.'),
  faith:trait('성서의 인연','✝','#e4d5a2',[2,4,6],[{echo:5,teamShield:4},{echo:8,teamShield:7,resist:10},{echo:12,teamShield:10,resist:18}],'성서와 기독교 전승을 통해 이어진 영기.'),
  atlas:trait('칼데아','✧','#8ce9ef',[2,4,6],[{teamMana:8,shield:7,attack:5},{teamMana:14,shield:14,attack:9},{teamMana:19,shield:21,echo:7,attack:12}],'인리보장기관과 그 항해에 직접 참여했던 인연.'),
  fuyuki:trait('후유키 성배전쟁','⌬','#b2c4ff',[2,4,6],[{focus:10,attack:7,magic:7},{focus:17,attack:12,magic:12,shield:11},{focus:24,attack:18,magic:18,shield:17}],'후유키 성배전쟁에 참여한 영령과 인연.'),
  seraph:trait('달의 성배','☽','#e1a8fa',[2,4,6],[{pulse:7,magic:5},{pulse:12,magic:9,chain:22},{pulse:19,magic:14,chain:35}],'문 셀, SE.RA.PH 및 달의 성배전쟁.'),
  fae:trait('요정국 브리튼','❈','#a1e4bd',[3,4,6],[{shield:8,magic:7},{shield:14,magic:12,freeze:.55},{shield:20,magic:18,freeze:.9}],'아발론 르 페이와 요정국의 영령.'),
  space:trait('서번트 유니버스','✺','#a8caff',[2,4,6],[{flurry:19,mana:7},{flurry:32,mana:14},{flurry:46,mana:21,range:1}],'우주를 무대로 활동하는 서번트 유니버스의 영기.'),
  sakura:trait('사쿠라 시리즈','❀','#f7a8de',[2,4,6],[{drain:9,magic:5},{drain:14,magic:9,chain:19},{drain:19,magic:14,chain:30}],'사쿠라 시리즈와 그 영기의 파생체.'),
  ocean:trait('항해자','⚓','#85d2ec',[2,3,5],[{crit:10,flurry:15},{crit:16,flurry:26,range:1},{crit:20,flurry:39,range:1}],'바다를 누빈 해적과 항해가들의 선단.'),
  americas:trait('아메리카 전승','✵','#f7a882',[2,4,6],[{attack:9,armor:8},{attack:16,armor:14,revive:8},{attack:23,armor:20,revive:14}],'아메리카 대륙의 역사적 인물과 전승.'),
  aztec:trait('다섯 번째 태양','◉','#ffc879',[2,3,5],[{rage:10,drain:5,hp:5},{rage:15,drain:8,hp:8},{rage:22,drain:11,hp:12}],'아즈텍·마야·중남미 신화.'),
  shogun:trait('일본 무가','❖','#f3b4bd',[2,4,6],[{crit:10,attack:7},{crit:17,attack:13,cleave:19},{crit:22,attack:19,cleave:28}],'헤이안 이후 일본의 무장과 검객, 사무라이 전승.'),
  yokai:trait('백귀야행','♨','#ef9db5',[2,4,6],[{hp:9,drain:7,rage:13},{hp:16,drain:11,rage:20,cleave:18},{hp:24,drain:16,rage:27,cleave:28}],'일본의 오니·요괴 전승과 그 혼혈 영기.'),
  europe:trait('유럽의 기록','❖','#e3c7ae',[2,4,6],[{hp:11,attack:8,magic:8},{hp:18,attack:14,magic:14,pulse:10},{hp:24,attack:20,magic:20,pulse:16}],'유럽의 역사와 기록을 바탕으로 소환된 영령.'),
  rus:trait('설원의 전승','❄','#9ecdfc',[2,3,5],[{hp:8,freeze:.6},{hp:15,freeze:.9,resist:13},{hp:22,freeze:1.2,resist:21}],'러시아와 동유럽 설원의 역사와 전승.'),
  charles:trait('샤를마뉴 전승','♔','#ffdda4',[2,3,5],[{shield:10,attack:11,crit:5},{shield:17,attack:15,crit:8,cleave:15},{shield:23,attack:21,crit:12,cleave:24}],'샤를마뉴의 열두 용사와 그 기사도 문학에 등장하는 인물.'),
  folk:trait('이야기의 주민','✾','#d6b4ed',[2,4,6],[{restore:9,magic:7},{restore:17,magic:13,echo:4},{restore:24,magic:20,echo:7}],'동화와 소설 속에서 태어난 인물들.'),
  boundary:trait('경계의 방문자','◈','#b0bafb',[2,3,5],[{hunter:12,resist:10,mana:11,attack:5},{hunter:18,resist:16,mana:18,attack:10,magic:6},{hunter:25,resist:21,mana:24,attack:14,magic:12}],'공의 경계, 월희, 프리즈마 이리야, 사건부와 레퀴엠 등 다른 세계에서 이어진 인연.'),
  halloween:trait('체이테의 밤','♜','#f3a893',[2,4],[{shield:7,mana:9},{shield:13,mana:17,teamShield:5}],'체이테성의 할로윈과 그 소동에서 나타난 영기.'),
  trung:trait('베트남의 자매','✿','#a7dfae',[1],[{armor:5,echo:3}],'베트남에서 함께 일어선 쯩 자매의 인연.'),
  outsider:trait('영역 밖의 것','◌','#bba2f2',[2,4,6],[{magic:8,shred:4},{magic:14,shred:7,drain:8},{magic:23,shred:11,drain:15}],'외우주의 존재와 닿은 영기.'),
  singularity:trait('특이점의 인연','✦','#76c5eb',[2,4,6],[{mana:8,crit:7},{mana:15,crit:12,focus:10},{mana:22,crit:18,focus:15}],'특이점과 이문대에서 맺어진 인연.'),
  beach:trait('여름 영기','♒','#88d9fa',[2,4,6],[{speed:8,shield:5},{speed:13,shield:11,restore:8},{speed:20,shield:15,restore:14}],'여름 행사에서 새로운 영기로 소환된 서번트.'),
  dragon:trait('용의 피','♨','#fb9d88',[2,4,6],[{hp:7,power:7},{hp:13,power:13,thorn:5},{hp:20,power:20,thorn:9}],'용종의 인자나 용의 특성을 지닌 영기.'),
  mechanical:trait('기계 영기','⚙','#b2c5d5',[2,4,6],[{armor:9,shield:5},{armor:16,shield:10,flurry:19},{armor:25,shield:16,flurry:27}],'기계 몸체나 기계계 특성을 지닌 영기.'),
  witch:trait('용의 마녀 군세','✸','#f090b1',[2,4,6],[{wrath:6,shred:4},{wrath:10,shred:7,burn:19},{wrath:16,shred:12,burn:28}],'오를레앙에서 용의 마녀와 함께 나타난 적대 영기.'),
  blades:trait('검의 달인','✦','#f0cb93',[2,4,6],[{attack:8},{attack:14,cleave:17},{attack:21,cleave:26}],'검을 주무기로 다루는 서번트.'),
  bows:trait('궁술','➶','#a7d9f4',[2,4,6],[{crit:8},{crit:13,flurry:20},{crit:19,flurry:29}],'활과 화살을 직접 쓰는 서번트.'),
  spears:trait('창의 달인','✝','#ecd6a5',[2,4,6],[{penetration:8},{penetration:15,focus:10},{penetration:22,focus:16}],'창을 사용해 싸우는 서번트.'),
  guardians:trait('수호의 맹세','⬢','#8feddb',[2,4,6],[{shield:9},{shield:17,armor:8},{shield:25,armor:14,guard:11}],'결계나 방패로 동료를 보호하는 영기.'),
  sorcery:trait('마술 공방','◇','#cfb4ff',[2,4,6],[{magic:8},{magic:13,chain:21},{magic:19,chain:33}],'직접 마술이나 주술을 주력으로 쓰는 영기.'),
  riding:trait('기승','⟐','#b6e1bd',[2,4,6],[{rush:1},{rush:2,speed:6},{rush:2,speed:12}],'기승 특성 또는 탈것을 지닌 영기.'),
 };
 const classes = {
  shielder:trait('실더','⬟','#9dedec',[1],[{shield:13}],'피해를 흡수하는 전열 클래스.'),
  saber:trait('세이버','⚔','#e8c9a0',[2,4,6],[{armor:7},{armor:13,cleave:12},{armor:20,cleave:21}],'세이버 클래스가 서로 검격을 이어간다.'),
  archer:trait('아처','➳','#98d7f2',[2,4,6],[{crit:8},{crit:14,range:1},{crit:20,range:1,focus:10}],'투사체를 사용하는 아처 클래스.'),
  lancer:trait('랜서','†','#ffc8a1',[2,4,6],[{penetration:8},{penetration:15,range:1},{penetration:22,range:1,rush:1}],'창격에 능한 랜서 클래스.'),
  rider:trait('라이더','⟐','#a8dca8',[2,4,6],[{speed:8},{speed:13,rush:1},{speed:19,rush:2}],'기동력이 뛰어난 라이더 클래스.'),
  caster:trait('캐스터','✶','#beadff',[2,4,6],[{mana:12},{mana:20,pulse:8},{mana:29,pulse:14}],'마력 수급이 빠른 캐스터 클래스.'),
  assassin:trait('어쌔신','◒','#e9a4c9',[2,4,6],[{flank:1,crit:5},{flank:1,crit:10,hunter:12},{flank:1,crit:15,hunter:20}],'개막에 적 후열을 노리는 어쌔신 클래스.'),
  berserker:trait('버서커','✸','#ffad94',[2,4,6],[{rage:17},{rage:29,attack:7},{rage:39,attack:12}],'체력이 낮아질수록 거세지는 버서커 클래스.'),
  ruler:trait('룰러','✝','#efd699',[2,4,6],[{resist:10},{resist:17,teamShield:5},{resist:25,teamShield:9}],'결계로 전열을 지키는 룰러 클래스.'),
  avenger:trait('어벤저','✴','#ff9cb0',[2,4,6],[{wrath:9},{wrath:15,attack:8},{wrath:20,attack:13}],'쓰러진 아군의 원한으로 마력을 모은다.'),
  alterEgo:trait('얼터에고','◈','#b6c8ff',[2,4,6],[{power:10},{power:17,chain:22},{power:24,chain:33}],'영기의 다른 측면이 분리된 클래스.'),
  moonCancer:trait('문 캔서','☽','#d0b5ff',[2,4,6],[{pulse:9},{pulse:15,shred:5},{pulse:21,shred:10}],'문 셀과 연결된 문 캔서 클래스.'),
  foreigner:trait('포리너','◯','#bca0fa',[2,4,6],[{shred:5},{shred:10,freeze:.55},{shred:15,freeze:.85}],'외부의 마력을 끌어오는 포리너 클래스.'),
  pretender:trait('프리텐더','◩','#96dccc',[2,4,6],[{restore:9},{restore:15,shield:8},{restore:22,shield:13}],'다른 진명을 둘러쓴 프리텐더 클래스.'),
  beast:trait('비스트','✺','#f6a5a1',[1,2],[{hp:5},{hp:12,drain:11}],'인류악의 규모를 가진 특수 클래스.'),
 };
 const traits = {...bonds,...classes};

 // Descriptions are derived from the same modifiers the simulator applies.
 for (const [key,data] of Object.entries(traits)) {
  data.kind = key in classes ? 'class' : 'bond';
  data.descriptions = data.mods.map(describe);
  data.members = [];
 }
 const items = [
  ['excalibur','엑스칼리버','별이 벼려 낸 성검. 기사왕이 검을 들어 올리자, 전장에서 스러진 이들이 끝내 놓지 않았던 소망이 한 줄기 빛으로 모였다.','검격',{attack:14,power:14,cleave:17}],
  ['avalon','아발론','바다 건너 닿을 수 없는 요정향. 마지막 전투를 마친 왕이 칼을 거두면, 성검을 품은 검집은 그 먼 낙원의 문을 연다.','수호',{hp:11,restore:24}],
  ['gaeBolg','게이 볼그','붉은 창끝이 움직이는 순간, 이미 심장은 꿰뚫려 있다. 얼스터의 맹견은 그 한 번의 찌르기로 싸움의 결말부터 정한다.','검격',{crit:15,penetration:14,hunter:14}],
  ['rhoAias','로 아이아스','트로이의 해안에서 헥토르의 창을 받아낸 방벽. 투창이 꽂힐 때마다 꽃잎이 한 겹씩 지고, 최후의 한 겹이 방패 뒤의 목숨을 지킨다.','수호',{armor:16,resist:13,shield:15}],
  ['cybele','키벨레','마안의 봉인이 풀리는 순간, 자줏빛 시선이 전장을 훑는다. 달아나려던 자들은 돌이 된 발보다 먼저 자신의 숨이 멎는 소리를 듣는다.','술식',{mana:18,freeze:1.2}],
  ['ruleBreaker','룰 브레이커','마녀가 칼끝을 대는 것만으로 맹세와 술식이 풀려난다. 몇 겹의 결계를 세운 마술사도 자신이 맺은 계약이 무너지는 순간만큼은 붙잡을 수 없다.','술식',{magic:16,shred:10,breakShield:1}],
  ['vimana','비마나','황금의 왕좌가 날개를 펴자, 닿을 수 없던 하늘마저 왕의 뜰이 된다. 지상에서 올려다보면 가장 먼저 보이는 것은 새벽빛처럼 번지는 금빛 항적이다.','기동',{speed:17,rush:2}],
  ['vasavi','바사비 샤크티','태양신의 아들이 황금 갑옷을 바쳐 얻은 단 한 번의 창. 신들의 왕이 내린 번개가 창끝에 모이면, 그 일격을 가로막을 신마저 사라진다.','술식',{power:25,burn:35}],
  ['aegis','아이기스','올림포스의 전장을 가른 방패. 아테나가 그것을 들어 올리자, 방패의 위광을 올려다본 군세에서 먼저 흔들린 것은 창끝이었다.','수호',{armor:22,thorn:18}],
  ['babylon','게이트 오브 바빌론','우루크의 왕이 모은 보물이 잠든 황금의 문. 왕이 손을 들어 보물고를 열자, 후세에 전설이 될 무장들이 일제히 전장을 조준한다.','술식',{mana:10,chain:74}],
  ['balmung','발뭉','사룡의 목을 벤 검에 쌓인 황혼의 마력. 지크프리트가 칼자루를 고쳐 쥐자, 지평선을 쓸고 간 빛 위로 용의 날개가 떨어진다.','검격',{attack:12,cleave:30,focus:12}],
  ['requiem','레퀴엠 포 데스','천재가 끝내 마침표를 찍지 못한 진혼곡. 아마데우스가 두 손을 펼치면, 숨죽인 전장에 죽은 자들을 위한 마지막 연주가 시작된다.','지원',{mana:16,shred:9,burn:20}],
  ['camelot','로드 카멜롯','어린 기사가 지켜 내기로 한 사람들 앞에 흰 성벽이 솟는다. 마슈가 방패를 든 한, 원탁이 지켜 온 이상은 한 걸음도 물러서지 않는다.','수호',{resist:17,teamShield:10}],
  ['barrel','블랙 배럴','별처럼 오래 산 존재에게도 남은 시간은 있다. 그 종말을 재어 탄환에 싣는 순간, 영원을 자처하던 것에도 처음으로 끝이 생긴다.','검격',{attack:12,hunter:25}],
  ['failnaught','페일노트','슬픔의 기사가 현을 한 줄 뜯는다. 바람이 보이지 않는 화살이 되어 지나가고, 상대는 현의 울림이 잦아들기도 전에 맞는다.','기동',{speed:10,crit:8,flurry:41}],
  ['kavacha','카바차 & 쿤달라','태양의 아들과 함께 태어난 황금의 무장. 카르나가 스스로 벗어 건네기 전까지, 그 빛은 자애로운 햇살이 닿듯 몸에서 한순간도 떨어지지 않았다.','수호',{hp:13,resist:13,guard:25}],
 ].map(([key,name,flavor,type,mods],index) => ({key,name,flavor,type,mods,index,description:describe(mods)}));
 const gear = Object.fromEntries(items.map(item => [item.key,item]));
 const materials = Object.fromEntries([
  ['obsidian','흑요예인'],['grease','흑수지'],['fang','용의 송곳니'],
  ['medal','대기사훈장'],['cog','무간의 톱니바퀴'],['page','금단의 페이지'],
  ['crystal','팔연쌍정'],['seed','세계수의 씨앗'],['star','황성의 조각'],
 ].map(([key,name],index) => [key,{key,name,index}]));
 const recipes = {
  excalibur:['obsidian','medal','star'], avalon:['medal','seed','crystal'], gaeBolg:['obsidian','fang','grease'],
  rhoAias:['seed','crystal','page'], cybele:['crystal','grease','star'], ruleBreaker:['obsidian','cog','page'],
  vimana:['cog','medal','star'], vasavi:['fang','medal','star'], aegis:['cog','medal','fang'],
  babylon:['medal','page','star'], balmung:['obsidian','fang','crystal'], requiem:['grease','page','seed'],
  camelot:['medal','cog','seed'], barrel:['obsidian','grease','cog'], failnaught:['seed','fang','page'],
  kavacha:['fang','crystal','grease'],
 };
 const equipmentRoles = {
  excalibur:['blade','ambush'], avalon:['guard','blade'], gaeBolg:['blade','ambush','shot'],
  rhoAias:['guard','blade'], cybele:['mage','ambush'], ruleBreaker:['mage'],
  vimana:['blade','ambush','shot'], vasavi:['blade','mage','shot'], aegis:['guard','blade'],
  babylon:['mage'], balmung:['blade','ambush'], requiem:['mage','guard'],
  camelot:['guard','blade'], barrel:['blade','shot','ambush'], failnaught:['shot','ambush','blade'],
  kavacha:['guard','blade'],
 };
 const equipmentBearers = {
  excalibur:[100100], avalon:[100100], gaeBolg:[300100], rhoAias:[200100],
  cybele:[400100,302700], ruleBreaker:[500100], vimana:[200200], vasavi:[300400],
  babylon:[200200,501800], balmung:[100800], requiem:[501500], camelot:[800100],
  barrel:[800100], failnaught:[200800], kavacha:[300400],
 };
 for (const item of items) {
  item.recipe = recipes[item.key];
  item.roles = equipmentRoles[item.key];
  item.bearers = equipmentBearers[item.key] || [];
 }
 const roleNames = {guard:'수호',blade:'전위',shot:'원거리',mage:'술식',ambush:'침투'};
 const orleansName = /잔 다르크|질 드 레|앙리 상송|마리 앙투아네트|모차르트|게오르기우스|엘리자베트 바토리|슈발리에 데옹|지크프리트|카밀라|아탈란테|마르타|팬텀 오브 디 오페라/;
 const optionalStory = [
  ['ulster',/쿠 훌린|스카사하|메이브|퍼거스|세탄타|콘라/],
  ['uruk',/길가메시|엔키두|이슈타르|에레쉬키갈|우투|시두리/],
  ['atlas',/마슈 키리에라이트|다 빈치|셜록 홈즈|^네모(?: |$|\()/],
  ['ocean',/^네모(?: |$|\()|콜럼버스|정일수/],
  ['threeKings',/제갈공명|사마의|진궁|여포|장각|조운|관우|황충|장비/],
  ['nile',/오지만디아스|니토크리스|클레오파트라|투탕카멘/],
  ['celtic',/핀 막 쿨|디어뮈드/],
  ['faith',/게오르기우스|잔 다르크|^마르타|^다윗|시바의 여왕|교황 요한나|아마쿠사 시로/],
  ['charles',/샤를마뉴|아스톨포|롤랑|브라다만테|만드리카르도/],
  ['fae',/캐스터 알트리아|알트리아 캐스터|바게스트|바반 시|멜뤼진|오베론|노크나레아|하베트롯|토네리코/],
 ];
 const weaponRecords = {
  bows:/아탈란테|트리스탄|오리온|아라쉬|에우리알레|로빈 후드|빌헬름 텔|다윗|파리스|케이론|토모에 고젠|아르주나|타와라 토타|제노비아|미나모토노 타메토모/,
  blades:/사사키 코지로|무사시|오키타|요시츠네|우시와카마루|곤도 이사미|야규|오카다 이조|사이토 하지메|마사무네|롤랑/,
  spears:/쿠 훌린|카르나|로물루스|레오니다스|헥토르|핀 막 쿨|디어뮈드|블라드 3세|브라다만테/,
 };
 const forceAbility = {
  800100:'ward', 400600:'ward', 300900:'ward', 900100:'ward', 401700:'heal', 501500:'curse',
  601200:'execute', 400100:'stun', 500100:'dispel', 200100:'volley', 100800:'wave',
  100100:'wave', 100200:'wave', 1100300:'wave', 700100:'strike', 203800:'rally', 200200:'wave', 3300200:'wave',
 };
 const shortNames = {
  800100:'마슈',401700:'마리',501500:'모차르트',601200:'상송',601300:'팬텀',100100:'아르토리아',100200:'세이버 얼터',
  1100300:'잔 다르크 얼터',2300500:'알퀘이드',3300200:'스페이스 에레쉬키갈',200800:'트리스탄',102600:'데옹',
  502800:'이리야',204200:'이리야[여름]',202700:'클로에',1101600:'클로에[여름]',
  501000:'파라켈수스',101300:'카이사르',500500:'안데르센',103200:'야규 무네노리',302600:'산타 릴리',
  601800:'히로인 X',702400:'히로인 X 얼터',2500300:'히로인 XX',2501600:'히로인 XX 얼터',
  2500800:'아이돌 X 얼터',1101200:'란마루 X',304000:'멜트릴리스 Λ',1001100:'바제트',
  3300100:'드라코',1101800:'우시고젠',2800700:'칼리오스트로',2300900:'C.I.E.L',2800800:'애비게일[산타]',
 };
 const verifiedOrigins = {
  202000:'uruk',402600:'uruk',1100900:'space',3300200:'space',1101200:'space',2300900:'space',2800900:'space',
  604000:'bakumatsu',2500500:'boundary',2501100:'aztec',2501300:'space',
  502800:'boundary',204200:'boundary',202700:'boundary',1101600:'boundary',304300:'boundary',1101400:'boundary',
  2800200:'boundary',603900:'boundary',1001700:'boundary',
  504500:'fae',704700:'fae',304800:'fae',901700:'fae',404200:'fae',2800600:'fae',
  300900:'olympus',900800:'olympus',901100:'olympus',604600:'china',1100600:'europe',203100:'europe',203400:'europe',
  500700:'europe',600500:'europe',701500:'nordic',901300:'europe',105200:'charles',900200:'faith',901600:'faith',
  601500:'fuyuki',502000:'fuyuki',201600:'seraph',2300300:'seraph',
  303800:'bakumatsu',901800:'bakumatsu',405200:'bakumatsu',702600:'bakumatsu',103200:'shogun',
  1000400:'halloween',1000500:'halloween',502600:'halloween',101000:'halloween',404600:'halloween',
  204500:'palms',202200:'europe',703600:'shogun',105300:'trung',
 };
 const extraAffiliations = {
  603900:['roundTable'],2300900:['boundary'],2800900:['boundary'],2800200:['olympus'],
  2500500:['americas'],2501100:['aztec'],900200:['shogun'],901600:['rome'],901100:['fuyuki'],
  202000:['uruk'],402600:['uruk'],1100900:['uruk'],3300200:['uruk'],2300600:['seraph'],
  1000400:['mechanical'],1000500:['mechanical'],502600:['orleans'],101000:['orleans'],404600:['orleans'],
 };
 const signatures = {
  800100:['citadel','#98dafe'], 100100:['sunblade','#ffe09d'], 100200:['eclipse','#f88aad'],
  102900:['sunblade','#d3ecff'], 100800:['dragonslayer','#89f5e2'], 100500:['theatre','#f6b77f'],
  200100:['blades','#aceaff'], 200200:['arsenal','#ffbb6f'], 201600:['blades','#d487f0'], 201300:['meteor','#a2ecff'],
  201100:['storm','#82beff'], 201500:['storm','#f6ac7c'], 200800:['strings','#f7a8bc'],
  300100:['redthread','#ff7c84'], 300700:['redthread','#f78b89'], 301300:['redthread','#c994ff'],
  300400:['solar','#ffb766'], 304800:['wing','#a5eaff'], 400100:['wing','#c7abfb'],
  400200:['charge','#f5bf7e'], 401200:['solar','#f4cb85'], 401700:['coronation','#ffd5e5'],
  400400:['wing','#f4d0ff'], 500100:['unweave','#d0afff'], 501500:['requiem','#d7c6fd'],
  501800:['arsenal','#86d8fb'], 502100:['wildfire','#ffab73'], 501700:['coronation','#c2fce9'],
  600100:['triptych','#94d6ef'], 601200:['verdict','#d1b8f5'], 102700:['triptych','#a7eedc'],
  700100:['stampede','#f3b284'], 702000:['redthread','#fa8ea0'], 900100:['citadel','#ffe1a5'],
  1100300:['wildfire','#e593ba'], 703300:['eclipse','#ffbe8f'], 704000:['eclipse','#9bc5ff'],
  2800100:['eclipse','#bda0fc'], 105200:['arsenal','#acecfc'], 901700:['wing','#a6c7fa'],
  1001600:['tidal','#96e0ff'], 2300500:['solar','#f6dab0'], 3300200:['eclipse','#ce97ff'],
 };
 function choreography(id,skill,role,np,detail) {
  const original = signatures[id];
  if (original) return {pattern:original[0],color:original[1],score:(id>>>4)%5,signature:true};
  const patterns = {
   ward:['citadel','coronation'],heal:['coronation','tidal'],blast:['storm','solar','wildfire'],
   wave:['sunblade','storm','meteor','tidal','eclipse'],execute:['verdict','redthread','triptych'],
   volley:['arsenal','strings','meteor'],strike:['triptych','stampede','dragonslayer'],
   pierce:['redthread','triptych'],stun:['unweave','storm'],dispel:['unweave'],curse:['eclipse','requiem'],rally:['coronation','theatre'],
  };
  const tag = np.name+' '+detail;
  const family = /용암|화상|화염|불꽃/.test(tag) ? ['wildfire','solar'] :
   /번개|전격|뇌명|뇌전/.test(tag) ? ['storm'] :
   /파도|바다|심해/.test(tag) ? ['tidal'] :
   /기사단|군세|기병/.test(tag) ? ['charge'] : role==='guard' && skill==='ward' ? ['citadel'] : patterns[skill];
  const form = (Math.imul(id,2654435761)>>>0)%31;
  return {pattern:family[form%family.length],color:/^#[a-f0-9]{6}$/i.test(np.color)?np.color:'#e1d4ff',score:form%7,signature:false};
 }
 function lineage(s,origin,region,tags) {
  const {name} = s;
  if (verifiedOrigins[s.assetId]) return verifiedOrigins[s.assetId];
  if (/서번트 유니버스|은하우주|란마루 별/.test(region+' '+origin)) return 'space';
  if (/이문대 브리튼|요정국|아발론 르 페이/.test(region+' '+origin) || tags.has('fae') && /영국|브리튼/.test(region)) return 'fae';
  if (tags.has('knightsOfTheRound') && s.assetId !== 800100 || /아서 왕 전설|아더 왕 전설/.test(origin)) return 'roundTable';
  if (orleansName.test(name)) return 'orleans';
  if (tags.has('shinsengumiServant') || tags.has('nobunaga') || /구다구다|오키타|사이토 하지메|사카모토 료마|오카다 이조|신사쿠|타케다 신겐|다케다 신겐|우에스기 겐신|센노 리큐|히미코|모리 나가요시/.test(name+' '+origin)) return 'bakumatsu';
  if (tags.has('sakuraSeries')) return 'sakura';
  if (tags.has('genji') || /헤이안|헤이케|오에산|겐지모노가타리|무라사키 시키부|세이 쇼나곤|아시야 도만|아베노 세이메이/.test(name+' '+origin)) return 'heian';
  if (tags.has('oni') || /오토기조시|키요히메|요괴/.test(origin)) return 'yokai';
  if (tags.has('roman') || /\bRoma\b|로마/.test(region)) return 'rome';
  if (/마하바라타|라마야나|인도/.test(origin+' '+region)) return 'divineIndia';
  if (/메소포타미아|수메르|바빌로니아|우루크/.test(origin+' '+region)) return 'uruk';
  if (/얼스터/.test(origin) || /쿠 훌린|^스카사하(?:\s|$|\()|메이브|퍼거스|세탄타/.test(name)) return 'ulster';
  if (/그리스|트로이|올림포스/.test(origin+' '+region) || tags.has('greekMythologyMales')) return 'olympus';
  if (/북유럽|발키리/.test(origin+' '+region) || tags.has('valkyrie')) return 'nordic';
  if (/이집트/.test(origin+' '+region)) return 'nile';
  if (/샤를마뉴/.test(origin)) return 'charles';
  if (/삼국지|삼국연의/.test(origin)) return 'threeKings';
  if (/공의 경계|마법사의 밤|프리즈마|월희|가월십야|Fate\/Requiem|로드 엘멜로이/.test(origin) || /료기 시키|알퀘이드|아오자키 아오코|쿠온지 아리스|시즈키 소쥬로/.test(name)) return 'boundary';
  if (/Fate[ /]?(EXTRA|EXTELLA)|SE\.RA\.PH|문 셀/i.test(origin+' '+region)) return 'seraph';
  if (/신약성서|구약성서|성서|성경|이스라엘/.test(origin+' '+region)) return 'faith';
  if (/마야|아즈텍|중남미/.test(origin+' '+region)) return 'aztec';
  if (/페르시아|중동|아라비아|서아시아/.test(origin+' '+region)) return 'palms';
  if (/켈트|피오나/.test(origin) || /아일랜드/.test(region)) return 'celtic';
  if (/카리브|해적|프랜시스 드레이크|에드워드 티치|앤 보니|메리 리드|바솔로뮤|콜럼버스|정일수/.test(region+' '+name)) return 'ocean';
  if (/미합중국|북미|아메리카|미국/.test(region)) return 'americas';
  if (/러시아|시베리아/.test(region)) return 'rus';
  if (/^마슈|다 빈치|셜록 홈즈|^네모(?: |$|\()|카독/.test(name) || /칼데아|남극/.test(region)) return 'atlas';
  if (/후유키/.test(region) || tags.has('FSNServant')) return 'fuyuki';
  if (/중국|중국사/.test(region+' '+origin)) return 'china';
  if (/일본/.test(region)) return 'shogun';
  if (tags.has('existenceOutsideTheDomain')) return 'outsider';
  if (tags.has('fairyTaleServant') || /전설|동화|소설|창작|환상/.test(origin)) return 'folk';
  if (/유럽|영국|프랑스|독일|이탈리아|헝가리|스페인|발칸|벨기에|루마니아|오스트리아|덴마크/.test(region)) return 'europe';
  return 'singularity';
 }
 function abilityOf(s,record,npMove) {
  const detail = record.detail || '';
  if (forceAbility[s.assetId]) return forceAbility[s.assetId];
  const offensive = /초?강력한.{0,25}공격|특공 공격|피해를|대미지/.test(detail);
  if (/강화.{0,10}해제/.test(detail) && offensive) return 'dispel';
  if (/적 전체/.test(detail) && offensive) return s.className === 'archer' ? 'volley' : 'wave';
  if (offensive && /스턴|석화|행동 불능/.test(detail)) return 'stun';
  if (offensive && /즉사/.test(detail)) return 'execute';
  if (offensive && /적 하나/.test(detail)) return /방어력 무시|관통/.test(detail) ? 'pierce' : 'strike';
  if (/아군.{0,40}(무적|방어력 UP|대미지 컷)/.test(detail)) return 'ward';
  if (/회복/.test(detail) && (!offensive || /아군/.test(detail))) return 'heal';
  if (!offensive && /공격력 DOWN|방어력 DOWN|저주|독 상태/.test(detail)) return 'curse';
  if (!offensive && /공격력 UP|크리티컬|NP (획득|차지)/.test(detail)) return 'rally';
  if (npMove?.kind === 'support') return /수호|방패|방어|결계/.test(npMove.lore || '') ? 'ward' : 'rally';
  return s.className === 'caster' || npMove?.kind === 'magic' ? 'blast' : 'strike';
 }
 const roster = catalog.map(s => {
  const id = s.assetId, rec = lore[id] || {}, tags = new Set(String(s.loreTraits || '').split(/\s+/));
  const origin = rec.origin || '', region = rec.region || '';
  const faction = lineage(s,origin,region,tags);
  const cls = s.className === 'beastEresh' ? 'beast' : s.className;
  if (!kits[id]) throw Error('Missing Fate Chess battle kit: '+id);
  const npMove = kits[id].moves[3], skill = abilityOf(s,rec,npMove);
  let role = {saber:'blade',archer:'shot',lancer:'blade',rider:'blade',caster:'mage',assassin:'ambush',berserker:'blade',ruler:'guard',shielder:'guard',avenger:'blade',alterEgo:'mage',moonCancer:'mage',foreigner:'mage',pretender:'mage',beast:'mage'}[cls];
  if (skill === 'ward' || id === 300900 || tags.has('defender')) role = 'guard';
  if (id === 401700) role = 'mage';
  const affiliations = [faction,cls,...(extraAffiliations[id] || [])];
  if (tags.has('associatedToTheArgo')) affiliations.push('argo');
  if (tags.has('FSNServant')) affiliations.push('fuyuki');
  if (tags.has('summerModeServant')) affiliations.push('beach');
  if (tags.has('sakuraSeries')) affiliations.push('seraph');
  if (tags.has('existenceOutsideTheDomain')) affiliations.push('outsider');
  if (tags.has('dragon')) affiliations.push('dragon');
  if (tags.has('mechanical')) affiliations.push('mechanical');
  if (/^잔 다르크\(얼터\)$|^질 드 레$|^샤를=앙리 상송$|^카밀라$|^아탈란테$|^마르타$|^팬텀 오브 디 오페라$/.test(s.name) && faction === 'orleans') affiliations.push('witch');
  if (cls === 'saber' || weaponRecords.blades.test(s.name)) affiliations.push('blades');
  if (weaponRecords.bows.test(s.name) || cls === 'archer' && rec.usesBow) affiliations.push('bows');
  if (cls === 'lancer' || weaponRecords.spears.test(s.name)) affiliations.push('spears');
  if (role === 'guard') affiliations.push('guardians');
  if (role === 'mage' && (rec.usesMage || cls === 'caster')) affiliations.push('sorcery');
  if (tags.has('riding')) affiliations.push('riding');
  for (const [bond,pattern] of optionalStory) if (pattern.test(s.name)) affiliations.push(bond);
  const links = [...new Set(affiliations)];
  const cost = costOf(s);
  if (![1,2,3,4,5].includes(cost) || !role || !kits[id]) throw Error('Invalid Fate Chess unit: '+id);
  for (const key of links) traits[key].members.push(id);
  const name = shortNames[id] || s.name;
  const techniques = kits[id].moves.slice(0,3).map(move => ({
   name:move.name,kind:move.kind,power:Math.max(70,Math.min(114,Number(move.power)||82)),color:move.color,
   form:move.kind==='support' ? /회복/.test(move.lore||'')?'heal':/보호막|결계|방어/.test(move.lore||'')?'ward':'rally' :
    /방어 약화|방어력.*감소/.test(move.lore||'')?'shred':move.kind==='magic'?'arcane':role==='shot'?'arrow':'slash',
  }));
  return {id,cost,role,cls,faction,links,name,fullName:s.name,skill,tier:s.loreTier,origin,region,techniques,
   choreography:choreography(id,skill,role,npMove,rec.detail||''),
   npName:rec.npName && !/^\?+$/.test(rec.npName) ? rec.npName : npMove.name,
   power:Math.max(85,Math.min(136,Number(npMove.power) || 100))};
 });
 const origins = new Set(roster.map(u => u.faction));
 const teamWide = new Set(['teamShield','teamMana']);
 const categorical = new Set(['flank','breakShield','range','rush']);
 for (const [key,t] of Object.entries(traits)) {
  const members = t.members.map(id => roster.find(u => u.id===id));
  const perCost = Array.from({length:5},(_,index) => members.filter(u => u.cost===index+1).length);
  const count = members.length, early = perCost[0]+perCost[1];
  if (!count) { delete traits[key]; continue; }
  t.origin = origins.has(key);
  t.distribution = perCost;
  if (t.steps.length > 1 && t.steps[0] > 1 && !['europe','sakura','ulster','divineIndia','palms','orleans','fae','witch'].includes(key)) {
   if (count >= 48 && early >= 12) t.steps = [3,5,7];
   else if (t.origin && count >= 23 && early >= 6) t.steps = [3,4,6];
   else if (count < 8 || early <= 1 && count <= 13) t.steps = t.steps.length===2 ? [2,3] : [2,3,Math.min(5,count)];
  }
  t.steps = [...new Set(t.steps.filter(n => n<=count))].sort((a,b)=>a-b);
  if (!t.steps.length) t.steps = [count];
  t.mods = t.mods.slice(0,t.steps.length);
  const factor = count>=36 ? .84 : count>24 ? .92 : count<=8 && t.origin ? 1.08 : 1;
  t.mods = t.mods.map(mods => Object.fromEntries(Object.entries(mods).map(([k,n]) => {
   const cap = teamWide.has(k)? .83 : 1;
   return [k,categorical.has(k)?n:Number((n*factor*cap).toFixed(k==='freeze'?2:0))];
  })));
  t.descriptions = t.mods.map(describe);
 }
 return {roster,traits,gear,items,materials,describe,roleNames};
}
if (typeof module === 'object' && module.exports) module.exports = createFateChessContent;
