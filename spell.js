/* ---------- 復活の呪文（データ引き継ぎ） ----------
   形式1（v1.6.0）：ひらがな。番号で記録（当時の並び順を下に固定して保存）
   形式2（v1.7.0〜）：英数字（Base64）またはひらがな。名前で記録するので、分野やマスが増えても読める
   新しい版は、過去のすべての形式を読み込めるようにする。 */
const APP_VERSION = '1.18.0';
const SPELL_FMT = 2;
const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわんがぎぐげござじずぜぞだでどばびぶべぼぱ';
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// 漢字形式：JIS第1・第2水準漢字（シフトJIS順）の先頭4096字。1文字12ビット。並びは変更しないこと
const KANJI = '亜唖娃阿哀愛挨姶逢葵茜穐悪握渥旭葦芦鯵梓圧斡扱宛姐虻飴絢綾鮎或粟袷安庵按暗案闇鞍杏以伊位依偉囲夷委威尉惟意慰易椅為畏異移維緯胃萎衣謂違遺医井亥域育郁磯一壱溢逸稲茨芋鰯允印咽員因姻引飲淫胤蔭院陰隠韻吋右宇烏羽迂雨卯鵜窺丑碓臼渦嘘唄欝蔚鰻姥厩浦瓜閏噂云運雲荏餌叡営嬰影映曳栄永泳洩瑛盈穎頴英衛詠鋭液疫益駅悦謁越閲榎厭円園堰奄宴延怨掩援沿演炎焔煙燕猿縁艶苑薗遠鉛鴛塩於汚甥凹央奥往応押旺横欧殴王翁襖鴬鴎黄岡沖荻億屋憶臆桶牡乙俺卸恩温穏音下化仮何伽価佳加可嘉夏嫁家寡科暇果架歌河火珂禍禾稼箇花苛茄荷華菓蝦課嘩貨迦過霞蚊俄峨我牙画臥芽蛾賀雅餓駕介会解回塊壊廻快怪悔恢懐戒拐改魁晦械海灰界皆絵芥蟹開階貝凱劾外咳害崖慨概涯碍蓋街該鎧骸浬馨蛙垣柿蛎鈎劃嚇各廓拡撹格核殻獲確穫覚角赫較郭閣隔革学岳楽額顎掛笠樫橿梶鰍潟割喝恰括活渇滑葛褐轄且鰹叶椛樺鞄株兜竃蒲釜鎌噛鴨栢茅萱粥刈苅瓦乾侃冠寒刊勘勧巻喚堪姦完官寛干幹患感慣憾換敢柑桓棺款歓汗漢澗潅環甘監看竿管簡緩缶翰肝艦莞観諌貫還鑑間閑関陥韓館舘丸含岸巌玩癌眼岩翫贋雁頑顔願企伎危喜器基奇嬉寄岐希幾忌揮机旗既期棋棄機帰毅気汽畿祈季稀紀徽規記貴起軌輝飢騎鬼亀偽儀妓宜戯技擬欺犠疑祇義蟻誼議掬菊鞠吉吃喫桔橘詰砧杵黍却客脚虐逆丘久仇休及吸宮弓急救朽求汲泣灸球究窮笈級糾給旧牛去居巨拒拠挙渠虚許距鋸漁禦魚亨享京供侠僑兇競共凶協匡卿叫喬境峡強彊怯恐恭挟教橋況狂狭矯胸脅興蕎郷鏡響饗驚仰凝尭暁業局曲極玉桐粁僅勤均巾錦斤欣欽琴禁禽筋緊芹菌衿襟謹近金吟銀九倶句区狗玖矩苦躯駆駈駒具愚虞喰空偶寓遇隅串櫛釧屑屈掘窟沓靴轡窪熊隈粂栗繰桑鍬勲君薫訓群軍郡卦袈祁係傾刑兄啓圭珪型契形径恵慶慧憩掲携敬景桂渓畦稽系経継繋罫茎荊蛍計詣警軽頚鶏芸迎鯨劇戟撃激隙桁傑欠決潔穴結血訣月件倹倦健兼券剣喧圏堅嫌建憲懸拳捲検権牽犬献研硯絹県肩見謙賢軒遣鍵険顕験鹸元原厳幻弦減源玄現絃舷言諺限乎個古呼固姑孤己庫弧戸故枯湖狐糊袴股胡菰虎誇跨鈷雇顧鼓五互伍午呉吾娯後御悟梧檎瑚碁語誤護醐乞鯉交佼侯候倖光公功効勾厚口向后喉坑垢好孔孝宏工巧巷幸広庚康弘恒慌抗拘控攻昂晃更杭校梗構江洪浩港溝甲皇硬稿糠紅紘絞綱耕考肯肱腔膏航荒行衡講貢購郊酵鉱砿鋼閤降項香高鴻剛劫号合壕拷濠豪轟麹克刻告国穀酷鵠黒獄漉腰甑忽惚骨狛込此頃今困坤墾婚恨懇昏昆根梱混痕紺艮魂些佐叉唆嵯左差査沙瑳砂詐鎖裟坐座挫債催再最哉塞妻宰彩才採栽歳済災采犀砕砦祭斎細菜裁載際剤在材罪財冴坂阪堺榊肴咲崎埼碕鷺作削咋搾昨朔柵窄策索錯桜鮭笹匙冊刷察拶撮擦札殺薩雑皐鯖捌錆鮫皿晒三傘参山惨撒散桟燦珊産算纂蚕讃賛酸餐斬暫残仕仔伺使刺司史嗣四士始姉姿子屍市師志思指支孜斯施旨枝止死氏獅祉私糸紙紫肢脂至視詞詩試誌諮資賜雌飼歯事似侍児字寺慈持時次滋治爾璽痔磁示而耳自蒔辞汐鹿式識鴫竺軸宍雫七叱執失嫉室悉湿漆疾質実蔀篠偲柴芝屡蕊縞舎写射捨赦斜煮社紗者謝車遮蛇邪借勺尺杓灼爵酌釈錫若寂弱惹主取守手朱殊狩珠種腫趣酒首儒受呪寿授樹綬需囚収周宗就州修愁拾洲秀秋終繍習臭舟蒐衆襲讐蹴輯週酋酬集醜什住充十従戎柔汁渋獣縦重銃叔夙宿淑祝縮粛塾熟出術述俊峻春瞬竣舜駿准循旬楯殉淳準潤盾純巡遵醇順処初所暑曙渚庶緒署書薯藷諸助叙女序徐恕鋤除傷償勝匠升召哨商唱嘗奨妾娼宵将小少尚庄床廠彰承抄招掌捷昇昌昭晶松梢樟樵沼消渉湘焼焦照症省硝礁祥称章笑粧紹肖菖蒋蕉衝裳訟証詔詳象賞醤鉦鍾鐘障鞘上丈丞乗冗剰城場壌嬢常情擾条杖浄状畳穣蒸譲醸錠嘱埴飾拭植殖燭織職色触食蝕辱尻伸信侵唇娠寝審心慎振新晋森榛浸深申疹真神秦紳臣芯薪親診身辛進針震人仁刃塵壬尋甚尽腎訊迅陣靭笥諏須酢図厨逗吹垂帥推水炊睡粋翠衰遂酔錐錘随瑞髄崇嵩数枢趨雛据杉椙菅頗雀裾澄摺寸世瀬畝是凄制勢姓征性成政整星晴棲栖正清牲生盛精聖声製西誠誓請逝醒青静斉税脆隻席惜戚斥昔析石積籍績脊責赤跡蹟碩切拙接摂折設窃節説雪絶舌蝉仙先千占宣専尖川戦扇撰栓栴泉浅洗染潜煎煽旋穿箭線繊羨腺舛船薦詮賎践選遷銭銑閃鮮前善漸然全禅繕膳糎噌塑岨措曾曽楚狙疏疎礎祖租粗素組蘇訴阻遡鼠僧創双叢倉喪壮奏爽宋層匝惣想捜掃挿掻操早曹巣槍槽漕燥争痩相窓糟総綜聡草荘葬蒼藻装走送遭鎗霜騒像増憎臓蔵贈造促側則即息捉束測足速俗属賊族続卒袖其揃存孫尊損村遜他多太汰詑唾堕妥惰打柁舵楕陀駄騨体堆対耐岱帯待怠態戴替泰滞胎腿苔袋貸退逮隊黛鯛代台大第醍題鷹滝瀧卓啄宅托択拓沢濯琢託鐸濁諾茸凧蛸只叩但達辰奪脱巽竪辿棚谷狸鱈樽誰丹単嘆坦担探旦歎淡湛炭短端箪綻耽胆蛋誕鍛団壇弾断暖檀段男談値知地弛恥智池痴稚置致蜘遅馳築畜竹筑蓄逐秩窒茶嫡着中仲宙忠抽昼柱注虫衷註酎鋳駐樗瀦猪苧著貯丁兆凋喋寵帖帳庁弔張彫徴懲挑暢朝潮牒町眺聴脹腸蝶調諜超跳銚長頂鳥勅捗直朕沈珍賃鎮陳津墜椎槌追鎚痛通塚栂掴槻佃漬柘辻蔦綴鍔椿潰坪壷嬬紬爪吊釣鶴亭低停偵剃貞呈堤定帝底庭廷弟悌抵挺提梯汀碇禎程締艇訂諦蹄逓邸鄭釘鼎泥摘擢敵滴的笛適鏑溺哲徹撤轍迭鉄典填天展店添纏甜貼転顛点伝殿澱田電兎吐堵塗妬屠徒斗杜渡登菟賭途都鍍砥砺努度土奴怒倒党冬凍刀唐塔塘套宕島嶋悼投搭東桃梼棟盗淘湯涛灯燈当痘祷等答筒糖統到董蕩藤討謄豆踏逃透鐙陶頭騰闘働動同堂導憧撞洞瞳童胴萄道銅峠鴇匿得徳涜特督禿篤毒独読栃橡凸突椴届鳶苫寅酉瀞噸屯惇敦沌豚遁頓呑曇鈍奈那内乍凪薙謎灘捺鍋楢馴縄畷南楠軟難汝二尼弐迩匂賑肉虹廿日乳入如尿韮任妊忍認濡禰祢寧葱猫熱年念捻撚燃粘乃廼之埜嚢悩濃納能脳膿農覗蚤巴把播覇杷波派琶破婆罵芭馬俳廃拝排敗杯盃牌背肺輩配倍培媒梅楳煤狽買売賠陪這蝿秤矧萩伯剥博拍柏泊白箔粕舶薄迫曝漠爆縛莫駁麦函箱硲箸肇筈櫨幡肌畑畠八鉢溌発醗髪伐罰抜筏閥鳩噺塙蛤隼伴判半反叛帆搬斑板氾汎版犯班畔繁般藩販範釆煩頒飯挽晩番盤磐蕃蛮匪卑否妃庇彼悲扉批披斐比泌疲皮碑秘緋罷肥被誹費避非飛樋簸備尾微枇毘琵眉美鼻柊稗匹疋髭彦膝菱肘弼必畢筆逼桧姫媛紐百謬俵彪標氷漂瓢票表評豹廟描病秒苗錨鋲蒜蛭鰭品彬斌浜瀕貧賓頻敏瓶不付埠夫婦富冨布府怖扶敷斧普浮父符腐膚芙譜負賦赴阜附侮撫武舞葡蕪部封楓風葺蕗伏副復幅服福腹複覆淵弗払沸仏物鮒分吻噴墳憤扮焚奮粉糞紛雰文聞丙併兵塀幣平弊柄並蔽閉陛米頁僻壁癖碧別瞥蔑箆偏変片篇編辺返遍便勉娩弁鞭保舗鋪圃捕歩甫補輔穂募墓慕戊暮母簿菩倣俸包呆報奉宝峰峯崩庖抱捧放方朋法泡烹砲縫胞芳萌蓬蜂褒訪豊邦鋒飽鳳鵬乏亡傍剖坊妨帽忘忙房暴望某棒冒紡肪膨謀貌貿鉾防吠頬北僕卜墨撲朴牧睦穆釦勃没殆堀幌奔本翻凡盆摩磨魔麻埋妹昧枚毎哩槙幕膜枕鮪柾鱒桝亦俣又抹末沫迄侭繭麿万慢満漫蔓味未魅巳箕岬密蜜湊蓑稔脈妙粍民眠務夢無牟矛霧鵡椋婿娘冥名命明盟迷銘鳴姪牝滅免棉綿緬面麺摸模茂妄孟毛猛盲網耗蒙儲木黙目杢勿餅尤戻籾貰問悶紋門匁也冶夜爺耶野弥矢厄役約薬訳躍靖柳薮鑓愉愈油癒諭輸唯佑優勇友宥幽悠憂揖有柚湧涌猶猷由祐裕誘遊邑郵雄融夕予余与誉輿預傭幼妖容庸揚揺擁曜楊様洋溶熔用窯羊耀葉蓉要謡踊遥陽養慾抑欲沃浴翌翼淀羅螺裸来莱頼雷洛絡落酪乱卵嵐欄濫藍蘭覧利吏履李梨理璃痢裏裡里離陸律率立葎掠略劉流溜琉留硫粒隆竜龍侶慮旅虜了亮僚両凌寮料梁涼猟療瞭稜糧良諒遼量陵領力緑倫厘林淋燐琳臨輪隣鱗麟瑠塁涙累類令伶例冷励嶺怜玲礼苓鈴隷零霊麗齢暦歴列劣烈裂廉恋憐漣煉簾練聯蓮連錬呂魯櫓炉賂路露労婁廊弄朗楼榔浪漏牢狼篭老聾蝋郎六麓禄肋録論倭和話歪賄脇惑枠鷲亙亘鰐詫藁蕨椀湾碗腕弌丐丕个丱丶丼丿乂乖乘亂亅豫亊舒弍于亞亟亠亢亰亳亶从仍仄仆仂仗仞仭仟价伉佚估佛佝佗佇佶侈侏侘佻佩佰侑佯來侖儘俔俟俎俘俛俑俚俐俤俥倚倨倔倪倥倅伜俶倡倩倬俾俯們倆偃假會偕偐偈做偖偬偸傀傚傅傴傲僉僊傳僂僖僞僥僭僣僮價僵儉儁儂儖儕儔儚儡儺儷儼儻儿兀兒兌兔兢竸兩兪兮冀冂囘册冉冏冑冓冕冖冤冦冢冩冪冫决冱冲冰况冽凅凉凛几處凩凭凰凵凾刄刋刔刎刧刪刮刳刹剏剄剋剌剞剔剪剴剩剳剿剽劍劔劒剱劈劑辨辧劬劭劼劵勁勍勗勞勣勦飭勠勳勵勸勹匆匈甸匍匐匏匕匚匣匯匱匳匸區卆卅丗卉卍凖卞卩卮夘卻卷厂厖厠厦厥厮厰厶參簒雙叟曼燮叮叨叭叺吁吽呀听吭吼吮吶吩吝呎咏呵咎呟呱呷呰咒呻咀呶咄咐咆哇咢咸咥咬哄哈咨咫哂咤咾咼哘哥哦唏唔哽哮哭哺哢唹啀啣啌售啜啅啖啗唸唳啝喙喀咯喊喟啻啾喘喞單啼喃喩喇喨嗚嗅嗟嗄嗜嗤嗔嘔嗷嘖嗾嗽嘛嗹噎噐營嘴嘶嘲嘸噫噤嘯噬噪嚆嚀嚊嚠嚔嚏嚥嚮嚶嚴囂嚼囁囃囀囈囎囑囓囗囮囹圀囿圄圉圈國圍圓團圖嗇圜圦圷圸坎圻址坏坩埀垈坡坿垉垓垠垳垤垪垰埃埆埔埒埓堊埖埣堋堙堝塲堡塢塋塰毀塒堽塹墅墹墟墫墺壞墻墸墮壅壓壑壗壙壘壥壜壤壟壯壺壹壻壼壽夂夊夐夛梦夥夬夭夲夸夾竒奕奐奎奚奘奢奠奧奬奩奸妁妝佞侫妣妲姆姨姜妍姙姚娥娟娑娜娉娚婀婬婉娵娶婢婪媚媼媾嫋嫂媽嫣嫗嫦嫩嫖嫺嫻嬌嬋嬖嬲嫐嬪嬶嬾孃孅孀孑孕孚孛孥孩孰孳孵學斈孺宀它宦宸寃寇寉寔寐寤實寢寞寥寫寰寶寳尅將專對尓尠尢尨尸尹屁屆屎屓屐屏孱屬屮乢屶屹岌岑岔妛岫岻岶岼岷峅岾峇峙峩峽峺峭嶌峪崋崕崗嵜崟崛崑崔崢崚崙崘嵌嵒嵎嵋嵬嵳嵶嶇嶄嶂嶢嶝嶬嶮嶽嶐嶷嶼巉巍巓巒巖巛巫已巵帋帚帙帑帛帶帷幄幃幀幎幗幔幟幢幤幇幵并幺麼广庠廁廂廈廐廏廖廣廝廚廛廢廡廨廩廬廱廳廰廴廸廾弃弉彝彜弋弑弖弩弭弸彁彈彌彎弯彑彖彗彙彡彭彳彷徃徂彿徊很徑徇從徙徘徠徨徭徼忖忻忤忸忱忝悳忿怡恠怙怐怩怎怱怛怕怫怦怏怺恚恁恪恷恟恊恆恍恣恃恤恂恬恫恙悁悍惧悃悚悄悛悖悗悒悧悋惡悸惠惓悴忰悽惆悵惘慍愕愆惶惷愀惴惺愃愡惻惱愍愎慇愾愨愧慊愿愼愬愴愽慂慄慳慷慘慙慚慫慴慯慥慱慟慝慓慵憙憖憇憬憔憚憊憑憫憮懌懊應懷懈懃懆憺懋罹懍懦懣懶懺懴懿懽懼懾戀戈戉戍戌戔戛戞戡截戮戰戲戳扁扎扞扣扛扠扨扼抂抉找抒抓抖拔抃抔拗拑抻拏拿拆擔拈拜拌拊拂拇抛拉挌拮拱挧挂挈拯拵捐挾捍搜捏掖掎掀掫捶掣掏掉掟掵捫捩掾揩揀揆揣揉插揶揄搖搴搆搓搦搶攝搗搨搏摧摯摶摎攪撕撓撥撩撈撼據擒擅擇撻擘擂擱擧舉擠擡抬擣擯攬擶擴擲擺攀擽攘攜攅攤攣攫攴攵攷收攸畋效敖敕敍敘敞敝敲數斂斃變斛斟斫斷旃旆旁旄旌旒旛旙无旡旱杲昊昃旻杳昵昶昴昜晏晄晉晁晞晝晤晧晨晟晢晰暃暈暎暉暄暘暝曁暹曉暾暼曄暸曖曚曠昿曦曩曰曵曷朏朖朞朦朧霸朮朿朶杁朸朷杆杞杠杙杣杤枉杰枩杼杪枌枋枦枡枅枷柯枴柬枳柩枸柤柞柝柢柮枹柎柆柧檜栞框栩桀桍栲桎梳栫桙档桷桿梟梏梭梔條梛梃檮梹桴梵梠梺椏梍桾椁棊椈棘椢椦棡椌棍棔棧棕';
const KANJI_IDX = new Map([...KANJI].map((c, i) => [c, i]));
const KANJI_HEAD = 'ルナジュモン：';
const ALLNODES = [...STAGES.flatMap(s => s.nodes.map(n => n.id)), 'kana'];
// 形式1のときの並び順（変更しないこと）
const V1_NODES = ['s1start', 's1harumi', 's1svc', 's1narumi', 's1hiino', 's1chikako', 's1aiko', 's1goal', 's2start', 's2aiko', 's2narumi', 's2hiino', 's2chikako', 's2harumi', 's2goal', 's3start', 's3a', 's3b', 's3goal', 's4start', 'final', 's4goal'];
const V1_CATS = ['二語関係', '語句の意味', '語句の用法', '熟語の成り立ち', '反意語・同意語', '空欄補充', '文の並べ替え', '長文読解', '推論', '損益算', '割合', '料金割引', '速さ', '通過算', '流水算', '仕事算', '確率', '場合の数', '集合', '代金精算', '分割払い', '平均', '濃度算', '年齢算', '比の分配', '表の読み取り'];
const V1_MINIS = ['add', 'rule', 'seq', 'same', 'goroku', 'g_ana', 'g_karuta', 'g_narabe', 'g_mogura', 'nani', 'machi'];
const LENS = ['short', 'normal', 'long'];

async function zip(bytes, inflate) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer());
  } catch (e) { return null; }
}
function enc12(bytes) {
  let bits = 0, acc = 0, s = '';
  for (const x of bytes) { acc = (acc << 8) | x; bits += 8; while (bits >= 12) { bits -= 12; s += KANJI[(acc >> bits) & 4095]; } acc &= (1 << bits) - 1; }
  if (bits) s += KANJI[(acc << (12 - bits)) & 4095];
  return s;
}
function dec12(s) {
  const out = [];
  let bits = 0, acc = 0;
  for (const ch of s) { const v = KANJI_IDX.get(ch); if (v === undefined) continue; acc = (acc << 12) | v; bits += 12; while (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); } acc &= (1 << bits) - 1; }
  return new Uint8Array(out);
}
function sum16(bytes) { let a = 7, b = 13; for (const x of bytes) { a = (a + x) % 251; b = (b + a) % 251; } return [a, b]; }
function enc6(bytes, alpha) {
  let bits = 0, acc = 0, s = '';
  for (const x of bytes) { acc = (acc << 8) | x; bits += 8; while (bits >= 6) { bits -= 6; s += alpha[(acc >> bits) & 63]; } acc &= (1 << bits) - 1; }
  if (bits) s += alpha[(acc << (6 - bits)) & 63];
  return s;
}
function dec6(s, alpha) {
  const out = [];
  let bits = 0, acc = 0;
  for (const ch of s) { const v = alpha.indexOf(ch); if (v < 0) continue; acc = (acc << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); acc &= (1 << bits) - 1; } }
  return new Uint8Array(out);
}
function spellData() {
  const sv = G.save;
  // 短くするため1文字のキーを使う。項目は名前（ID）で持つので、版が変わっても読める
  const o = { f: SPELL_FMT, a: APP_VERSION, t: [G.settings.speed, G.settings.len, +!!G.settings.assist, +!!G.settings.navi, +!!G.settings.tap2, +!!G.settings.unlocked, +!!G.settings.voice] };
  if ((G.settings.endings || []).length) o.e = G.settings.endings.join(',');
  if (Object.keys(SPISTAT).length) o.q = SPISTAT;
  if (sv) o.s = { n: sv.name, g: sv.stage, c: Object.keys(sv.cleared).filter(k => sv.cleared[k]).join(','), h: sv.shards.join(','), d: +!!sv.done, p: G.points, b: sv.best || {}, v: sv.navi || 0, k: +!!sv.kana, ...(sv.flags && Object.keys(sv.flags).length ? { f: sv.flags } : {}) };
  o.w = G.points;
  return o;
}
async function makeSpell(style) {
  const raw = new TextEncoder().encode(JSON.stringify(spellData()));
  const z = await zip(raw);
  const body = z && z.length < raw.length ? z : raw;
  const all = new Uint8Array([0xF2, body === raw ? 0 : 1, ...body]);
  const bytes = new Uint8Array([...all, ...sum16(all)]);
  if (style === 'kanji') {
    const k = enc12(bytes);
    return { text: (MODE === 'skin' ? 'AZUL:' : KANJI_HEAD) + k, len: k.length };
  }
  if (style === 'kana') {
    const k = enc6(bytes, KANA);
    const groups = k.match(/.{1,5}/g) || [];
    const lines = [];
    for (let i = 0; i < groups.length; i += 3) lines.push(groups.slice(i, i + 3).join(' '));
    return { text: lines.join('\n'), len: k.length };
  }
  const b = enc6(bytes, B64);
  // 英数字形式：先頭に形式名、8文字ごとに空白（空白は読み込み時に無視される）
  return { text: `LRM${SPELL_FMT}:` + (b.match(/.{1,8}/g) || []).join(' '), len: b.length };
}
function checkBytes(bytes) {
  for (const cut of [0, 1, 2]) {
    const b = bytes.slice(0, bytes.length - cut);
    if (b.length < 3) continue;
    const body = b.slice(0, -2), cs = sum16(body);
    if (cs[0] === b[b.length - 2] && cs[1] === b[b.length - 1]) return body;
  }
  return null;
}
async function readSpell(text) {
  const t = text.trim();
  let bytes;
  const m = t.match(/LRM(\d+)\s*:/);
  const kanjiCount = [...t].filter(c => KANJI_IDX.has(c)).length;
  const hiA = t.indexOf('ルナジュモン'), hiB = t.indexOf('AZUL:');
  const hi = hiA >= 0 ? hiA : hiB;
  if (hi >= 0) {
    // 見出しのあとに続く漢字だけを読む（前後のあいさつ文などは無視）
    const rest = [...t.slice(hi).replace(/^(ルナジュモン[：:]?|AZUL:)/, '')];
    let body = '';
    for (const c of rest) { if (KANJI_IDX.has(c)) body += c; else if (/\s/.test(c)) continue; else break; }
    bytes = dec12(body);
  } else if (kanjiCount > 8) bytes = dec12(t);
  else if (m) bytes = dec6((t.slice(m.index + m[0].length).match(/^[A-Za-z0-9+/\s]+/) || [''])[0].replace(/\s/g, ''), B64);
  else if (/[A-Za-z0-9+/]{12,}/.test(t) && !/[ぁ-ん]/.test(t)) bytes = dec6(t.replace(/[^A-Za-z0-9+/]/g, ''), B64);
  else bytes = dec6(t, KANA);
  if (bytes.length < 4) throw new Error('短すぎます');
  const data = checkBytes(bytes);
  if (!data) throw new Error(MODE === 'skin' ? 'コードが正しくありません（途中が欠けていないか確認してください）' : '呪文がまちがっています（途中が欠けていないか確認してね）');
  let fmt = 1, flag = data[0], raw = data.slice(1);
  if (data[0] === 0xF2) { fmt = 2; flag = data[1]; raw = data.slice(2); }
  else if (data[0] >= 0xF3) throw new Error(`新しい形式${data[0] - 0xF0}のデータです。最新版で読み込んでください`);
  if (flag === 1) { raw = await zip(raw, true); if (!raw) throw new Error('このブラウザでは圧縮されたデータを読み込めません'); }
  let o;
  try { o = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { throw new Error('中身を読み取れませんでした'); }
  return fmt === 1 ? fromV1(o) : fromV2(o);
}
// 形式1（番号で記録）→ 形式2の形に変換
function fromV1(o) {
  const n = { fmt: 1, app: '1.6.0' };
  if (o.t) n.settings = { speed: o.t[0] || 1, len: LENS[o.t[1]] || 'normal', assist: !!o.t[2], navi: !!o.t[3], tap2: !!o.t[4] };
  if (o.q) { n.spi = {}; V1_CATS.forEach((k, i) => { if (o.q[i]) n.spi[k] = o.q[i]; }); }
  if (o.n !== undefined) {
    const best = {};
    (o.b || []).forEach((v, i) => { if (v >= 0 && V1_MINIS[i]) best[V1_MINIS[i]] = v; });
    n.save = { name: o.n, stage: o.s, cleared: (o.c || []).map(i => V1_NODES[i]).filter(Boolean), shards: (o.h || []).map(i => V1_NODES[i]).filter(Boolean), done: !!o.d, points: o.p || 0, best };
    n.points = o.p || 0;
  }
  return n;
}
function fromV2(o) {
  const n = { fmt: o.f || 2, app: o.a };
  if (Array.isArray(o.t)) n.settings = { speed: o.t[0], len: o.t[1], assist: o.t[2] === undefined ? undefined : !!o.t[2], navi: o.t[3] === undefined ? undefined : !!o.t[3], tap2: o.t[4] === undefined ? undefined : !!o.t[4], unlocked: o.t[5] === undefined ? undefined : !!o.t[5], voice: o.t[6] === undefined ? undefined : !!o.t[6] };
  if (o.e) n.endings = String(o.e).split(',').filter(Boolean);
  if (o.q) n.spi = o.q;
  if (o.s) n.save = { name: o.s.n, stage: o.s.g, cleared: String(o.s.c || '').split(',').filter(Boolean), shards: String(o.s.h || '').split(',').filter(Boolean), done: !!o.s.d, points: o.s.p, best: o.s.b, navi: o.s.v || 0, kana: !!o.s.k, flags: o.s.f || {} };
  if (o.w !== undefined) n.points = o.w; else if (o.s && o.s.p !== undefined) n.points = o.s.p;
  return n;
}
// 知らない項目は無視し、足りない項目は初期値で補う（古い呪文も新しい呪文もできるだけ読む）
function applySpell(o) {
  const st = o.settings || {};
  Object.assign(G.settings, {
    speed: +st.speed || G.settings.speed, len: LENS.includes(st.len) ? st.len : G.settings.len,
    assist: st.assist ?? G.settings.assist, navi: st.navi ?? G.settings.navi, tap2: st.tap2 ?? G.settings.tap2,
  });
  if (st.unlocked) G.settings.unlocked = true;
  if (st.voice !== undefined) G.settings.voice = st.voice;
  if (Array.isArray(o.endings)) G.settings.endings = [...new Set([...(G.settings.endings || []), ...o.endings.filter(id => ENDINGS.some(e => e.id === id))])];
  if (o.points !== undefined) G.points = Math.max(0, o.points | 0);
  if (o.spi && typeof o.spi === 'object') {
    SPISTAT = {};
    for (const [k, v] of Object.entries(o.spi)) if (Array.isArray(v) && v.length === 2) SPISTAT[k] = [v[0] | 0, v[1] | 0];
    spiSave();
  }
  if (o.save) {
    const s = o.save;
    const cleared = {};
    (s.cleared || []).forEach(id => { if (ALLNODES.includes(id)) cleared[id] = true; });
    const best = {};
    for (const [k, v] of Object.entries(s.best || {})) if (MINIS.some(m => m.id === k)) best[k] = v | 0;
    G.save = { name: String(s.name || 'みつき').replace(/[<>&"']/g, '').slice(0, 8) || 'みつき', stage: Math.min(STAGES.length, Math.max(1, s.stage | 0)), cleared, shards: (s.shards || []).filter(id => ALLNODES.includes(id)), done: !!s.done, best, navi: Math.max(0, s.navi | 0), kana: !!s.kana, flags: {} };
    for (const [k, v] of Object.entries(s.flags || {})) if (/^[\w.]{1,32}$/.test(k) && ['string', 'number', 'boolean'].includes(typeof v)) G.save.flags[k] = typeof v === 'string' ? v.slice(0, 64) : v;
    const firstNode = STAGES[G.save.stage - 1].nodes[0].id;
    G.save.cleared[firstNode] = true;
    CHARS.P.name = G.save.name;
  }
  store();
}
async function copyText(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const ta = $('#spell-out');
    if (ta) { ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } }
  }
  if (btn) btn.textContent = ok ? 'コピーしました！' : '長押し・全選択でコピーしてね';
}
async function spellMenu() {
  const what = await modal(`<h3>${MODE === 'skin' ? 'データ引き継ぎ' : '復活の呪文'}</h3><p>${MODE === 'skin' ? '学習記録と設定を引き継ぎコードにして書き出します。別の端末やブラウザでコードを入力すると、記録がそのまま引き継がれます。' : '今のセーブデータ（進行・ポイント・ミニゲームの記録・言語/非言語の成績・設定）を呪文にして書き出します。別の端末やブラウザで呪文を入力すると、続きから遊べます。'}</p>
    <p><small>プログラム版 ${APP_VERSION}・形式${SPELL_FMT}。新しい版は、昔の版で作った${MODE === 'skin' ? 'コード' : '呪文'}もそのまま読み込めます。このブラウザへの保存はこれまでどおり自動で行われます。</small></p>`,
  [{ t: '閉じる', v: null }, { t: MODE === 'skin' ? 'コードを入力する' : '呪文を入力する', v: 'in' }, { t: MODE === 'skin' ? 'コードを書き出す' : '呪文を書き出す', v: 'out', main: true }]);
  if (what === 'out') {
    let style = 'kanji';
    const today = new Date();
    const stamp = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`;
    for (;;) {
      const sp = await makeSpell(style);
      const again = await new Promise(res => {
        modal(`<h3>${MODE === 'skin' ? '引き継ぎコード' : 'あなたの復活の呪文'}</h3>
          <div class="seg"><button class="${style === 'kanji' ? 'on' : ''}" id="sp-kanji">漢字（最短）</button><button class="${style === 'b64' ? 'on' : ''}" id="sp-b64">英数字</button><button class="${style === 'kana' ? 'on' : ''}" id="sp-kana">ひらがな</button></div>
          <p><small>${stamp} 時点・プログラム版 ${APP_VERSION}・${sp.len}文字。「コピーする」を押して、LINEやTeams、メモアプリにそのまま貼り付けてください。途中に改行や空白が入っても読み込めます。</small></p>
          <textarea id="spell-out" class="spell ${style}" readonly rows="${Math.min(9, Math.ceil(sp.len / (style === 'b64' ? 32 : 15)) + 1)}">${esc(sp.text)}</textarea>
          <div class="row" style="justify-content:flex-start;margin-top:8px"><button class="btn main" id="spell-copy">コピーする</button></div>`, [{ t: '閉じる', v: null, main: true }]).then(res);
        $('#spell-out').addEventListener('focus', e => e.target.select());
        $('#spell-copy').addEventListener('click', e => copyText(sp.text, e.currentTarget));
        $('#sp-b64').addEventListener('click', () => { $('#modal').classList.remove('on'); res('b64'); });
        $('#sp-kanji').addEventListener('click', () => { $('#modal').classList.remove('on'); res('kanji'); });
        $('#sp-kana').addEventListener('click', () => { $('#modal').classList.remove('on'); res('kana'); });
      });
      if (!again) return;
      style = again;
    }
  }
  if (what === 'in') {
    let msg = '';
    for (;;) {
      const text = await modal(`<h3>${MODE === 'skin' ? '引き継ぎコードを入力' : '復活の呪文を入力'}</h3><p><small>${MODE === 'skin' ? 'コピーした引き継ぎコードをそのまま貼り付けてください。' : '漢字の呪文（ルナジュモン：〜／AZUL:〜）、英数字の呪文（LRM2:〜）、ひらがなの呪文、昔の版の呪文のどれでも入力できます。'}空白・改行は自動で無視します。<b>今のこのブラウザのセーブは上書きされます。</b></small></p>
        <textarea id="spell-in" class="spell" rows="6" placeholder="${MODE === 'skin' ? 'ここに貼り付け' : 'LRM2:… / ルナジュモン：… / ひらがなの呪文'}"></textarea><p class="warn">${esc(msg)}</p>`,
      [{ t: 'やめる', v: null }, { t: '復活する', v: () => $('#spell-in').value, main: true }]);
      if (!text) return;
      try {
        const o = await readSpell(text);
        applySpell(o);
        await modal(`<h3>${MODE === 'skin' ? '引き継ぎました' : '復活しました！'}</h3><p>${MODE === 'skin' ? '学習記録と設定を読み込みました。' : o.save ? `${esc(G.save.name)}・${STAGES[G.save.stage - 1].title}・${G.points.toLocaleString()}pt` : '設定と成績を読み込みました。'}</p><p><small>${MODE === 'skin' ? 'コード' : '呪文'}を作ったプログラム版：${esc(o.app || '不明')}（形式${o.fmt || 1}）</small></p>`);
        goHome();
        return;
      } catch (e) { msg = `読み込めませんでした：${e.message}`; }
    }
  }
}
