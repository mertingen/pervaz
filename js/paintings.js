var PAINTINGS = [
  {
    id: '01', plate: 'Leonardo', title: 'Mona Lisa', artist: 'Leonardo da Vinci', year: 'yak. 1503–1519', place: 'Louvre, Paris', src: 'assets/tablolar/01.jpg',
    p1: 'Leonardo da Vinci bu portreyi 1503 ile 1519 arasında kavak panel üzerine yaptı. Oturan kadın, Floransalı tüccar Francesco del Giocondo’nun eşi Lisa Gherardini olarak kabul edilir. Yüzün kenarındaki yumuşak gölge, Leonardo’nun sfumato dediği geçişten gelir.',
    p2: 'Tablo I. François’nın koleksiyonuna girdi ve bugün Louvre’dadır. 1911’de Vincenzo Peruggia onu müzeden çıkardı. 1913’te İtalya’da bulunup Paris’e döndü.'
  },
  {
    id: '02', plate: 'Leonardo', title: 'Son Akşam Yemeği', artist: 'Leonardo da Vinci', year: '1490’ların sonu', place: 'Santa Maria delle Grazie, Milano', src: 'assets/tablolar/02.jpg',
    p1: 'Leonardo bu sahneyi Milano’da Santa Maria delle Grazie manastırının yemekhanesine, Ludovico Sforza için işledi. İsa’nın sofrada, aranızdan biri bana ihanet edecek dediği anı gösterir. On iki havari üçerli gruplar halinde iki yana açılır.',
    p2: 'Bu gerçek bir fresk değildir. Leonardo boyayı kurumuş sıvaya deneysel bir bağlayıcıyla sürdü; yüzey daha o yüzyılda dökülmeye başladı. 1943’teki bombardımanda yemekhane yıkıldı, kum torbalarıyla korunan duvar ayakta kaldı.'
  },
  {
    id: '03', plate: 'Leonardo', title: 'Kakımlı Kadın', artist: 'Leonardo da Vinci', year: 'yak. 1489–1491', place: 'Czartoryski Müzesi, Kraków', src: 'assets/tablolar/03.jpg',
    p1: 'Leonardo bu portreyi Milano’da, Ludovico Sforza’nın gözdesi Cecilia Gallerani için yaptı. Ceviz panel üzerine yağlıboyadır. Kucağındaki kakım, Ludovico’nun 1488’de aldığı Kakım Nişanı’yla ilişkilendirilir.',
    p2: 'Tablo sonra Czartoryski koleksiyonuna girdi ve bugün Kraków’daki Czartoryski Müzesi’ndedir. İkinci Dünya Savaşı’nda Almanya’ya götürüldü, savaş bitince Polonya’ya döndü.'
  },
  {
    id: '06', plate: 'Michelangelo', title: 'Doni Tondo', artist: 'Michelangelo', year: 'yak. 1506', place: 'Uffizi, Floransa', src: 'assets/tablolar/06.png',
    p1: 'Michelangelo bu yuvarlak panoyu Agnolo Doni ile Maddalena Strozzi için yaptı. Tempera ile ahşaba işlenmiştir. Kutsal Aile önde durur. Arka plandaki çıplak figürlerin kim olduğu üzerine tek bir okuma yoktur.',
    p2: 'Yuvarlak format, ev içi için ısmarlanan tondolara uyar. Michelangelo’nun panel resimleri arasında günümüze kalan az sayıdaki işten biridir. Bugün Uffizi’dedir.'
  },
  {
    id: '07', plate: 'Michelangelo', title: 'Adem’in Yaratılışı', artist: 'Michelangelo', year: '1508–1512', place: 'Sistina Şapeli, Vatikan', src: 'assets/tablolar/07.jpg',
    p1: 'Michelangelo, Sistina Şapeli’nin tavanına bu sahneyi II. Julius için fresk olarak yaptı. Adem uzanır, Tanrı bir grup figürün içinde ona doğru eğilir. İki parmak neredeyse değer.',
    p2: 'Sahne, tavandaki Yaradılış dizisinin ortasındadır. Tavan 1512’de açıldı. Yüzyıllar boyunca is ve mum isi birikti. 1980’lerdeki temizlikte renkler yeniden ortaya çıktı. Fresk bugün de şapelin tavanındadır.'
  },
  {
    id: '08', plate: 'Raffaello', title: 'Atina Okulu', artist: 'Raffaello', year: '1509–1511', place: 'Stanza della Segnatura, Vatikan', src: 'assets/tablolar/08.jpg',
    p1: 'Raffaello bu freski Vatikan’da Stanza della Segnatura’nın duvarına yaptı. Oda, II. Julius’un kütüphanesi olarak kullanılıyordu. Ortada Platon göğü gösterir, Aristoteles yere. Çevrelerinde filozoflar ve geometriciler durur.',
    p2: 'Platon’un yüzü geleneksel olarak Leonardo’ya benzetilir. Önde dirseğini mermere dayamış figür sonradan eklenmiş, Herakleitos ve Michelangelo ile ilişkilendirilmiştir. Fresk hâlâ o odadadır.'
  },
  {
    id: '09', plate: 'Raffaello', title: 'Sistina Meryemi', artist: 'Raffaello', year: 'yak. 1512', place: 'Gemäldegalerie, Dresden', src: 'assets/tablolar/09.jpg',
    p1: 'Raffaello bu tuvali Piacenza’daki San Sisto manastırı için, II. Julius’un isteğiyle yaptı. Meryem bulutların arasından iner. Yanında Aziz Sixtus ve Aziz Barbara vardır. Alt kenarda iki çocuk melek parapete dayanır.',
    p2: '1754’te August III tabloyu Dresden’e taşıdı. Bugün Gemäldegalerie Alte Meister’dedir. İkinci Dünya Savaşı’nda kent bombalanırken tablo saklandı, sonra müzeye döndü.'
  },
  {
    id: '13', plate: 'Botticelli', title: 'Venüs’ün Doğuşu', artist: 'Sandro Botticelli', year: 'yak. 1485', place: 'Uffizi, Floransa', src: 'assets/tablolar/13.jpg',
    p1: 'Botticelli bu tempera tuvali yaklaşık 1485’te yaptı. Venüs bir deniz kabuğunun üstünde kıyıya gelir. Solda Zefir ve Chloris üfler, sağda bir Hora ona çiçekli bir örtü tutar.',
    p2: 'Siparişin kime ait olduğu bir belgeyle kesinleşmiş değildir; iş Medici çevresine bağlanır. Tuval uzun süre Medici villalarındaydı. Zemin o yıllarda Floransa’da seyrek görülen bir kumaş tuvaldir. Bugün Uffizi’dedir.'
  },
  {
    id: '14', plate: 'Botticelli', title: 'Primavera', artist: 'Sandro Botticelli', year: 'yak. 1480', place: 'Uffizi, Floransa', src: 'assets/tablolar/14.jpg',
    p1: 'Primavera, tempera ile ahşap panoya yapılmıştır. Ortada Venüs durur. Sağda Zefir, Chloris’e uzanır; yanında çiçek saçan Flora vardır. Solda üç güzellik, onların üstünde Merkür.',
    p2: '1499 envanterinde Lorenzo di Pierfrancesco de’ Medici’nin Floransa’daki evinde kayıtlıdır. Anlamı tek bir metne kilitlenmiş değildir. Bugün Uffizi’dedir.'
  },
  {
    id: '19', plate: 'Masaccio', title: 'Kutsal Üçlü', artist: 'Masaccio', year: 'yak. 1427', place: 'Santa Maria Novella, Floransa', src: 'assets/tablolar/19.jpg',
    p1: 'Masaccio bu freski Santa Maria Novella’nın duvarına yaptı. Tonozlu şapel tek bir kaçış noktasıyla kuruludur. İsa çarmıhta, Baba arkasında, güvercin ikisinin arasındadır. Dışarıda diz çökmüş iki bağışçı vardır.',
    p2: 'Lahdin üstündeki iskeletin yazısı, bakan kişiye bir zaman senin gibi olduğunu söyler. Fresk sonradan bir sunakla kapatıldı ve 19. yüzyılda yeniden ortaya çıkarıldı. Bugün de aynı kilisenin duvarındadır.'
  },
  {
    id: '21', plate: 'Piero', title: 'Kırbaçlanma', artist: 'Piero della Francesca', year: 'yak. 1455–1465', place: 'Galleria Nazionale delle Marche, Urbino', src: 'assets/tablolar/21.png',
    p1: 'Piero della Francesca bu küçük panoyu yağlıboya ve tempera ile ahşaba yaptı. Solda, geride, İsa bir sütuna bağlı kırbaçlanır. Sağda, önde, üç adam durur.',
    p2: 'Üç adamın kim olduğu üzerinde uzlaşma yoktur. Düzinelerce siyasi ve teolojik okuma önerilmiştir. Perspektif döşemesi, Piero’nun mekânı ölçülü kurmasının açık örneklerindendir. Pano bugün Urbino’dadır.'
  },
  {
    id: '23', plate: 'Piero', title: 'Urbino Dükü ve Düşesi', artist: 'Piero della Francesca', year: 'yak. 1473–1475', place: 'Uffizi, Floransa', src: 'assets/tablolar/23.jpg',
    p1: 'Piero, Federico da Montefeltro ile Battista Sforza’yı iki kanatlı bir portrede karşılıklı resmetti. Yağlıboya, ahşap üzerinedir. Federico profilde durur; turnuvadaki kırık burnu gizlenmez. Battista 1472’de ölmüştü, portresi ölümünden sonra bitmiş olabilir.',
    p2: 'Panoların arkasında ikisinin zafer alayları vardır. Urbino tepeleri, açık arazide tanınır. Çift bugün Uffizi’dedir.'
  },
  {
    id: '27', plate: 'Tiziano', title: 'Meryem’in Göğe Alınışı', artist: 'Tiziano', year: '1516–1518', place: 'Santa Maria Gloriosa dei Frari, Venedik', src: 'assets/tablolar/27.jpg',
    p1: 'Tiziano bu panoyu Frari kilisesinin ana sunağı için yaptı. Altta havariler, ortada yükselen Meryem, üstte Baba vardır. Yağlıboya, büyük bir ahşap panodur. Bu, Tiziano’nun Venedik’teki ilk büyük açık siparişiydi.',
    p2: 'Pano 19. yüzyılda Accademia’ya taşındı, sonra yeniden Frari sunağına kondu. Bugün de o sunaktadır. Aşağıdan bakılmak üzere kurulmuştur.'
  },
  {
    id: '28', plate: 'Tiziano', title: 'Baküs ve Ariadne', artist: 'Tiziano', year: '1520–1523', place: 'National Gallery, Londra', src: 'assets/tablolar/28.jpg',
    p1: 'Tiziano bu tuvali Ferrara dükü I. Alfonso d’Este’nin camerino’su için yaptı. Theseus’un bırakıp gittiği Ariadne kıyıda döner. Baküs arabasından atlar. Çita koşumları ve yıldız tacı sahnededir.',
    p2: 'Dizi, Ferrara’daki odaya Bacchus ve Venüs konulu tuvaller olarak düşünülmüştü. Bu tuval 1826’da Londra’ya geldi ve bugün National Gallery’dedir. İmza, sarı sürahinin üstündedir.'
  },
  {
    id: '29', plate: 'Tiziano', title: 'Urbino Venüsü', artist: 'Tiziano', year: '1534', place: 'Uffizi, Floransa', src: 'assets/tablolar/29.jpg',
    p1: 'Tiziano bu tuvali Guidobaldo II della Rovere için yaptı. Çıplak bir kadın bir yatakta uzanır, ayakucunda bir köpek uyur. Arkada iki hizmetçi bir sandığın başına eğilmiştir. Venüs adı sonradan yerleşmiştir.',
    p2: 'Guidobaldo tabloyu evlenmesi sırasında istemiş, 1538’de eline geçtiği mektuplarda yazar. Giorgione’nin Uyuyan Venüs’ündeki yatış burada bir iç mekâna alınmıştır. Tuval bugün Uffizi’dedir.'
  },
  {
    id: '30', plate: 'Giorgione', title: 'Fırtına', artist: 'Giorgione', year: 'yak. 1506–1508', place: 'Gallerie dell’Accademia, Venedik', src: 'assets/tablolar/30.jpg',
    p1: 'Giorgione bu tuvali yağlıboya ile yaptı. Solda genç bir adam durur, sağda bir kadın çocuğunu emzirir. Arkada bir şimşek kenti aydınlatır. Konunun ne olduğu hiçbir belgede yazmaz.',
    p2: 'Röntgen, adamın yerinde daha önce başka bir figür olduğunu göstermiştir. Tablo, Giorgione’nin az sayıdaki kesin işi arasında sayılır. Bugün Venedik’te Gallerie dell’Accademia’dadır.'
  },
  {
    id: '33', plate: 'Veronese', title: 'Kana Düğünü', artist: 'Paolo Veronese', year: '1563', place: 'Louvre, Paris', src: 'assets/tablolar/33.jpg',
    p1: 'Paolo Veronese bu tuvali Venedik’te San Giorgio Maggiore manastırının yemekhanesi için yaptı. Tuval çok büyüktür. Ortada İsa, suyun şaraba döndüğü sofrada oturur. Ön plandaki çalgıcılar geleneksel olarak Veronese, Tiziano, Tintoretto ve Bassano diye gösterilir.',
    p2: '1797’de Napoléon’un birlikleri tuvali Paris’e götürdü. Bugün Louvre’dadır. Yemekhane için yapılmış olması, sofranın göz hizasında uzamasını açıklar.'
  },
  {
    id: '36', plate: 'Mantegna', title: 'Ölü İsa', artist: 'Andrea Mantegna', year: 'yak. 1480', place: 'Pinacoteca di Brera, Milano', src: 'assets/tablolar/36.jpg',
    p1: 'Mantegna bu panoyu tempera ile tuvale yaptı. İsa’nın bedeni ayaklardan bakılarak kısaltılmıştır. Yaralar tabana yakındır. Solda Meryem ve bir başka yaslı figür kesilmiş gibi durur.',
    p2: 'Mantegna 1506’da öldüğünde pano hâlâ kendi evindeydi. Aşırı kısaltma, seyirciyi ayakucuna çeker. Bugün Milano’da Pinacoteca di Brera’dadır.'
  },
  {
    id: '41', plate: 'Van Eyck', title: 'Arnolfini Portresi', artist: 'Jan van Eyck', year: '1434', place: 'National Gallery, Londra', src: 'assets/tablolar/41.jpg',
    p1: 'Jan van Eyck bu çift portresini meşe üzerine yağlıboya yaptı. Duvarın yazısı Johannes de eyck fuit hic der ve yılı verir. Çift el ele tutuşur. Arkada dışbükey bir ayna, odayı ve kapıdaki iki figürü yansıtır.',
    p2: 'Çiftin Giovanni Arnolfini ve eşi olduğu uzun süre kabul edildi. Bugün kimlikleri tartışmalıdır. Evlilik sözleşmesi okuması da sonradan sorgulandı. Köpek, portakallar ve avize sahnededir. Pano bugün National Gallery’dedir.'
  },
  {
    id: '42', plate: 'Van Eyck', title: 'Gent Mihrabı', artist: 'Hubert ve Jan van Eyck', year: '1432', place: 'Saint Bavo, Gent', src: 'assets/tablolar/42.jpg',
    p1: 'Gent Mihrabı çok kanatlı bir iştir. 1432’de Saint Bavo Katedrali’nde açıldı. Kapalıyken müjde ve bağışçılar, açıkken Mistik Kuzu’ya tapınma vardır. Yazıt, Hubert’in başladığını ve Jan’ın bitirdiğini söyler. Hubert’in payı tartışılır.',
    p2: '1934’te Adil Yargıçlar panosu çalındı ve hâlâ yerine konmadı. Orada Jef Van der Veken’in kopyası durur. Mihrab birkaç kez kentten çıkarıldı, her seferinde katedrale döndü. Bugün de Saint Bavo’dadır.'
  },
  {
    id: '43', plate: 'Weyden', title: 'Çarmıhtan İndiriliş', artist: 'Rogier van der Weyden', year: 'yak. 1435', place: 'Prado, Madrid', src: 'assets/tablolar/43.jpg',
    p1: 'Rogier van der Weyden bu panoyu meşe üzerine yaptı. Leuven’de arbaletçiler loncası, kent dışındaki Notre-Dame şapeli için ısmarlamıştı. Köşelerdeki küçük arbalet izleri bu loncaya aittir. İsa indirilirken Meryem aynı çizgide yığılır.',
    p2: 'Pano sonra Macaristan Mary’sinin koleksiyonuna, oradan İspanyol sarayına geçti. Altın zemin bir manzara değildir. Figürler sığ bir nişin içine sıkışır. Bugün Prado’dadır.'
  },
  {
    id: '44', plate: 'Bosch', title: 'Dünyevi Zevkler Bahçesi', artist: 'Hieronymus Bosch', year: 'yak. 1490–1510', place: 'Prado, Madrid', src: 'assets/tablolar/44.jpg',
    p1: 'Bu, meşe üzerine yapılmış bir üçkanatlıdır. Kapalı kanatlar, üçüncü gündeki dünyayı grizayla gösterir. Açılınca solda cennet, ortada kalabalık bahçe, sağda cehennem vardır. Bosch imza atmamıştır.',
    p2: 'Siparişin sahibi belgelenmemiştir. Pano Nassau koleksiyonundan II. Felipe’ye geçti. Ortadaki bahçedeki figürlerin tek tek anlamı çözülmüş değildir. Bugün Prado’dadır.'
  },
  {
    id: '45', plate: 'Dürer', title: 'Yirmi Sekiz Yaş Otoportresi', artist: 'Albrecht Dürer', year: '1500', place: 'Alte Pinakothek, Münih', src: 'assets/tablolar/45.jpg',
    p1: 'Albrecht Dürer bu otoportreyi 1500’de, 28 yaşında, ahşap üzerine yağlıboya yaptı. Yazıt yılı ve yaşı verir. Yüz cepheden bakar, el kürk yakaya değer. Bu duruş, kutsal ikonalardaki cephe düzenini hatırlatır.',
    p2: 'Dürer’in boyalı üç otoportresinin sonuncusudur. Monogramı A ve D harfleridir. Saç iki yana ayrılır, fon kararır. Bugün Münih’te Alte Pinakothek’tedir.'
  },
  {
    id: '46', plate: 'Holbein', title: 'Elçiler', artist: 'Hans Holbein', year: '1533', place: 'National Gallery, Londra', src: 'assets/tablolar/46.jpg',
    p1: 'Hans Holbein bu çift portreyi meşe üzerine yaptı. Solda Fransa’nın Londra elçisi Jean de Dinteville, sağda Lavaur piskoposu Georges de Selve durur. Raflarda gökyüzü ve yeryüzü bilimlerinin aletleri, bir ud ve bir ilahi kitabı vardır.',
    p2: 'Zemindeki leke, yandan bakınca bir kurukafaya dönüşür. Sol üst köşede bir çarmıh, yeşil perdenin ardında yarı gizlidir. Pano 1890’da National Gallery’ye girdi ve bugün oradadır.'
  },
  {
    id: '47', plate: 'Bruegel', title: 'Karda Avcılar', artist: 'Pieter Bruegel', year: '1565', place: 'Kunsthistorisches Museum, Viyana', src: 'assets/tablolar/47.jpg',
    p1: 'Pieter Bruegel bu panoyu ahşap üzerine yaptı. Antwerp’te Niclaes Jonghelinck için hazırlanan aylar dizisinin kış panosudur. Avcılar ve köpekler bir sırtta döner. Aşağıda patenciler, solda bir ateş ve bir han vardır.',
    p2: 'Altı panoluk diziden bugün beşi durur. Ağaçlardaki saksağanlar ve uzaktaki dağlar kışı tek bakışta toplar. Bu pano Viyana’daki Kunsthistorisches Museum’dadır.'
  },
  {
    id: '51', plate: 'Rembrandt', title: 'Gece Devriyesi', artist: 'Rembrandt', year: '1642', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/51.jpg',
    p1: 'Rembrandt bu büyük grup portresini 1642’de bitirdi. Resmî adı, Yüzbaşı Frans Banninck Cocq komutasındaki II. bölge milis bölüğüdür. Cocq siyah giyer, teğmen Willem van Ruytenburch sarıdır. Bölük karanlık bir geçitten sokağa adım atar.',
    p2: 'Gece Devriyesi adı sonradan takılmıştır. Sahne gece değildir. Tablo Amsterdam Müzesi’nin koleksiyonundadır ve Rijksmuseum’da asılıdır.'
  },
  {
    id: '52', plate: 'Rembrandt', title: 'Dr. Tulp’un Anatomi Dersi', artist: 'Rembrandt', year: '1632', place: 'Mauritshuis, Lahey', src: 'assets/tablolar/52.jpg',
    p1: 'Rembrandt bu tuvali 1632’de, Amsterdam cerrahlar loncasının toplantı odası için yaptı. Dr. Nicolaes Tulp, kolun kaslarını gösterir. Çevredeki hekimlerin bir kısmı, portrede yer almak için siparişe katılmıştır. Sol üstte 1632 tarihi ve imza vardır.',
    p2: '1828’de loncanın dul sandığı tabloyu satmak istedi. Kral I. Willem’in kararı satışı durdurdu. Devlet tuvali satın alıp Mauritshuis’e koydu. Bugün de oradadır.'
  },
  {
    id: '53', plate: 'Rembrandt', title: 'Yahudi Gelin', artist: 'Rembrandt', year: 'yak. 1665–1669', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/53.jpg',
    p1: 'Rembrandt bu çifti yaklaşık 1665 ile 1669 arasında resmetti. Adam elini kadının göğsüne koyar. Yahudi Gelin adı 19. yüzyıl başında, bir Amsterdam koleksiyoncusunun düğün okumasından kalmıştır. Bu okuma artık kabul edilmez.',
    p2: 'Çiftin kim olduğu belirsizdir. Öneriler arasında İshak ile Rebeka da vardır. Rembrandt’ın daha erken bir çizimi bu okumaya dayanak gösterilir. Kesin bir belge yoktur. Tuval bugün Rijksmuseum’dadır.'
  },
  {
    id: '54', plate: 'Rembrandt', title: 'Müsrif Oğulun Dönüşü', artist: 'Rembrandt', year: 'yak. 1667–1669', place: 'Ermitaj, Sankt-Peterburg', src: 'assets/tablolar/54.jpg',
    p1: 'Rembrandt bu tuvali yaşamının son yıllarında yaptı. 1669’daki ölümünden önceki iki yıl içinde bittiği düşünülür. Diz çökmüş oğul, babasının kucağına kapanır. Yanda duran figürler sahneyi seyreder.',
    p2: 'Konu, Luka İncili’ndeki müsrif oğul meselidir. Tablo bugün Sankt-Peterburg’daki Ermitaj Müzesi’ndedir.'
  },
  {
    id: '55', plate: 'Rembrandt', title: 'Kumaş Loncasının Denetçileri', artist: 'Rembrandt', year: '1662', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/55.jpg',
    p1: 'Rembrandt bu toplu portreyi 1662’de yaptı. Amsterdam kumaş loncasının denetçileri masanın çevresinde oturur. Hollanda’daki adı Staalmeesters’tir. Kumaşın niteliğini yoklayan görevlilerdir. Arkada bir hizmetkâr durur.',
    p2: 'Beş adam başını kaldırır, sanki odaya biri girmiştir. Rembrandt’ın son büyük grup portresi diye anılır. Tuval bugün Rijksmuseum’dadır.'
  },
  {
    id: '56', plate: 'Rembrandt', title: 'İki Daireli Otoportre', artist: 'Rembrandt', year: 'yak. 1665–1669', place: 'Kenwood House, Londra', src: 'assets/tablolar/56.jpg',
    p1: 'Rembrandt bu otoportreyi yaklaşık 1665 ile 1669 arasında tuvale yaptı. Elinde palet ve fırça vardır. Başında beyaz bir takke, üstünde koyu bir giysi durur. Arkada, duvarda iki daire çizilidir.',
    p2: 'Dairelerin ne anlama geldiği üzerinde tek bir okuma yoktur. Rembrandt kırktan fazla boyalı otoportre bıraktı. Bu tuval bugün Londra’da Kenwood House’tadır.'
  },
  {
    id: '57', plate: 'Vermeer', title: 'İnci Küpeli Kız', artist: 'Johannes Vermeer', year: 'yak. 1665', place: 'Mauritshuis, Lahey', src: 'assets/tablolar/57.jpg',
    p1: 'Vermeer bu başı yaklaşık 1665’te tuvale yaptı. Kız omzunun üstünden döner. Mavi ve sarı örtü, kulağındaki iri küpe ışığı tutar. Belirli bir kişinin portresi olduğu belgelenmemiştir.',
    p2: 'Tablo yüzyıllar boyunca başka adlarla anıldı. İnci Küpeli Kız adı 20. yüzyılın sonuna doğrudur. 1902’den beri Mauritshuis’tedir.'
  },
  {
    id: '58', plate: 'Vermeer', title: 'Sütçü Kız', artist: 'Johannes Vermeer', year: 'yak. 1658–1661', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/58.png',
    p1: 'Vermeer bu tuvali yaklaşık 1658 ile 1661 arasında yaptı. Mutfakta bir hizmetçi, toprak bir kaptan sürahiye süt döker. Ekmek, sepet ve ayak ısıtıcısı masadadır. Sütçü adı sonradan yerleşmiştir.',
    p2: 'Işık soldan, pencerenin önündeki figüre düşer. Tuval bugün Amsterdam’daki Rijksmuseum’dadır.'
  },
  {
    id: '59', plate: 'Vermeer', title: 'Delft Manzarası', artist: 'Johannes Vermeer', year: 'yak. 1659–1661', place: 'Mauritshuis, Lahey', src: 'assets/tablolar/59.jpg',
    p1: 'Vermeer kentini yaklaşık 1659 ile 1661 arasında, suyun karşı kıyısından resmetti. Bu, bilinen tek şehir manzarasıdır. Delft’ten iki küçük sokak resmi daha vardır. Biri Küçük Sokak’tır. Diğeri kayıptır.',
    p2: 'Kayıklar, sur ve çan kulesi sakin bir havada durur. Tablo 1822’de kurulan Mauritshuis koleksiyonundadır ve bugün de oradadır.'
  },
  {
    id: '60', plate: 'Vermeer', title: 'Resim Sanatı', artist: 'Johannes Vermeer', year: 'yak. 1666–1668', place: 'Kunsthistorisches Museum, Viyana', src: 'assets/tablolar/60.jpg',
    p1: 'Vermeer bu tuvali yaklaşık 1666 ile 1668 arasında yaptı. Ressam sırtı dönük oturur, modeli resmeder. Perde bir yana çekilmiştir. Sahne, resim sanatının alegorisi diye okunur.',
    p2: 'Tuval Avusturya Cumhuriyeti’nindir ve Viyana’daki Kunsthistorisches Museum’da asılıdır. Vermeer’in en büyük işleri arasındadır.'
  },
  {
    id: '61', plate: 'Vermeer', title: 'Dantelci', artist: 'Johannes Vermeer', year: 'yak. 1669–1670', place: 'Louvre, Paris', src: 'assets/tablolar/61.jpg',
    p1: 'Vermeer bu küçük tuvali yaklaşık 1669 ile 1670 arasında yaptı. Sarı giysili genç kadın mekiklerini tutar ve iğnesini yastığa batırır. Önündeki ipler ve yastık, dantel yastığıdır.',
    p2: 'Şekil az yer kaplar, dikkat işe toplanır. Tablo bugün Louvre’dadır.'
  },
  {
    id: '62', plate: 'Vermeer', title: 'Astronom', artist: 'Johannes Vermeer', year: '1668', place: 'Louvre, Paris', src: 'assets/tablolar/62.jpg',
    p1: 'Vermeer bu tuvali 1668’de bitirdi. Bir adam pencerenin önünde gök küresine eğilir. Dolapta kitaplar, arkada bir tablo vardır. Ölçüsü yaklaşık 51’e 45 santimetredir.',
    p2: 'Aynı yıllarda yaptığı Coğrafyacı ayrı bir tuvaldir ve Frankfurt’taki Städel’dedir. Astronom bugün Louvre’dadır.'
  },
  {
    id: '63', plate: 'Hals', title: 'Gülen Şövalye', artist: 'Frans Hals', year: '1624', place: 'Wallace Collection, Londra', src: 'assets/tablolar/63.jpg',
    p1: 'Frans Hals bu portreyi 1624’te yaptı. Sağ üstteki yazı, modelin 26 yaşında olduğunu ve yılı verir. Kim olduğu bilinmez. Bıyığı yukarı kıvrılır. Gülmez. Gülümsemesi kapalıdır.',
    p2: 'Gülen Şövalye adı Viktorya döneminde, tablo 1872–1875’te Bethnal Green’de sergilenince çıktı. Portre bugün Londra’daki Wallace Collection’dadır.'
  },
  {
    id: '64', plate: 'Hals', title: 'Aziz Georgius Muhafızlarının Şöleni', artist: 'Frans Hals', year: '1616', place: 'Frans Hals Müzesi, Haarlem', src: 'assets/tablolar/64.jpg',
    p1: 'Frans Hals bu şöleni 1616’da resmetti. Haarlem’deki Aziz Georgius milis bölüğünün subayları bir masa çevresindedir. Bayrak, kadehler ve sırmalı kuşaklar durur. Bu, Hals’ın milis bölüklerine yaptığı beş büyük portresinin ilkidir.',
    p2: 'Tuval bugün Haarlem’deki Frans Hals Müzesi’ndedir ve müzenin başlıca işlerindendir.'
  },
  {
    id: '65', plate: 'Leyster', title: 'Otoportre', artist: 'Judith Leyster', year: '1633', place: 'National Gallery of Art, Washington', src: 'assets/tablolar/65.jpg',
    p1: 'Judith Leyster bu otoportreyi 1633’te Haarlem’de Aziz Luka loncasına başyapıt olarak sundu. Fırçası elindedir. Şövalyedeki gülen figür, başka bir işinden alınmıştır. Üstündeki giysi, ıslak boyanın yanında giyilecek bir iş elbisesi değildir.',
    p2: 'Tablo uzun süre Frans Hals’a verildi. Washington’daki National Gallery of Art onu 1949’da alınca yeniden Leyster’e bağlandı. Bugün oradadır.'
  },
  {
    id: '66', plate: 'Fabritius', title: 'Saka Kuşu', artist: 'Carel Fabritius', year: '1654', place: 'Mauritshuis, Lahey', src: 'assets/tablolar/66.jpg',
    p1: 'Carel Fabritius bu küçük panoyu 1654’te imzaladı. Zincirli bir saka kuşu, kutunun üstünde, gerçek boyuta yakın durur. İş bir göz aldanmasıdır. Bir pencere pervazına ya da bir kapağa ait olmuş olabilir.',
    p2: 'Fabritius aynı yıl Delft’teki barut patlamasında öldü. Panonun o sırada atölyesinde olması mümkündür. Bu kesin değildir. Pano 1896’dan beri Mauritshuis’tedir.'
  },
  {
    id: '67', plate: 'De Hooch', title: 'Delft’te Bir Avlu', artist: 'Pieter de Hooch', year: '1658', place: 'National Gallery, Londra', src: 'assets/tablolar/67.jpg',
    p1: 'Pieter de Hooch bu avluyu 1658’de tuvale yaptı. Soldaki kemerde “P.D.H. / A 1658” imzası vardır. Bir kadın ve bir çocuk taş döşeli avludadır. Açık kapı, arkadaki sokağa ve ikinci bir odaya bakar.',
    p2: 'Bu, de Hooch’un Delft yıllarındaki ev ve avlu resimlerindendir. Tuval bugün Londra’daki National Gallery’dedir.'
  },
  {
    id: '68', plate: 'Steen', title: 'Aziz Nikolaos Şöleni', artist: 'Jan Steen', year: 'yak. 1665–1668', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/68.jpg',
    p1: 'Jan Steen bu tuvali yaklaşık 1665 ile 1668 arasında yaptı. Sahne 5 Aralık gecesidir. Hollanda’da bu gece Aziz Nikolaos, yani Sinterklaas kutlanır. Evde çocuklar armağanlara bakmaktadır. Biri sevinir, bir oğlan ağlar.',
    p2: 'Büyükler gülümser, yerlerde oyuncak ve ekmek vardır. Tuval bugün Rijksmuseum’dadır.'
  },
  {
    id: '69', plate: 'Ruisdael', title: 'Wijk bij Duurstede’de Yel Değirmeni', artist: 'Jacob van Ruisdael', year: 'yak. 1670', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/69.jpg',
    p1: 'Jacob van Ruisdael bu değirmeni yaklaşık 1670’te tuvale yaptı. Değirmen, ırmağın üstündeki sette yükselir. Bulutlar alçaktır. Solda yelkenliler, sağda sete çıkan birkaç figür vardır.',
    p2: 'Tablo Amsterdam Müzesi’nindir ve Rijksmuseum’a ödünç verilmiştir. Bugün orada asılıdır.'
  },
  {
    id: '70', plate: 'Ruisdael', title: 'Haarlem ve Ağartma Tarlaları', artist: 'Jacob van Ruisdael', year: 'yak. 1665–1670', place: 'Timken Museum of Art, San Diego', src: 'assets/tablolar/70.jpg',
    p1: 'Jacob van Ruisdael bu panoramayı yaklaşık 1665 ile 1670 arasında yaptı. Ufuk alçaktır. Haarlem’in kilisesi kentin üstünde durur. Öndeki tarhlarda keten ağartılır. Kum tepeleri seyirciyi manzaradan ayırır.',
    p2: 'Ruisdael Haarlem’i ve ağartma tarlalarını birden fazla kez resmetti. Bu tuval San Diego’daki Timken Museum of Art’tadır.'
  },
  {
    id: '71', plate: 'Hobbema', title: 'Middelharnis Yolu', artist: 'Meindert Hobbema', year: '1689', place: 'National Gallery, Londra', src: 'assets/tablolar/71.jpg',
    p1: 'Meindert Hobbema bu tuvali 1689’da yaptı. Düz bir yol, yüksek ağaçların arasından Middelharnis köyüne gider. Köy, Güney Hollanda’da Goeree-Overflakkee adasındadır. Yolda bir adam yürümektedir.',
    p2: 'Tuval 103,5’e 141 santimetredir. Bugün Londra’daki National Gallery’dedir.'
  },
  {
    id: '72', plate: 'Avercamp', title: 'Buz Patencileri', artist: 'Hendrick Avercamp', year: 'yak. 1608', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/72.jpg',
    p1: 'Hendrick Avercamp bu kış gününü yaklaşık 1608’de meşe panoya yaptı. Donmuş suyun üstünde patenciler, kolf oynayanlar ve yürüyenler vardır. Sağda bir kızak, solda bir kilise durur. Çıplak ağaçlar göğü böler.',
    p2: 'Küçük figürler tek tek işlenmiştir. Pano bugün Rijksmuseum’dadır.'
  },
  {
    id: '73', plate: 'Potter', title: 'Genç Boğa', artist: 'Paulus Potter', year: '1647', place: 'Mauritshuis, Lahey', src: 'assets/tablolar/73.jpg',
    p1: 'Paulus Potter bu boğayı 1647’de, hemen hemen gerçek boyutta tuvale yaptı. İmza ve tarih durur. Potter Kasım 1625’te doğmuştu. Tuvali bitirdiğinde 22 yaşındaydı. 1654’te, otuzuna varmadan öldü.',
    p2: 'Çayırda inek, koyun ve bir çoban da vardır. Böcekler bile tek tek işlenmiştir. 18. ve 19. yüzyılda tablo çok övüldü. Bugün Mauritshuis’tedir.'
  },
  {
    id: '74', plate: 'Cuyp', title: 'Dordrecht’te Maas', artist: 'Aelbert Cuyp', year: 'yak. 1650', place: 'National Gallery of Art, Washington', src: 'assets/tablolar/74.jpg',
    p1: 'Aelbert Cuyp bu tuvali yaklaşık 1650’de yaptı. Dordrecht’te Maas nehrinde gemiler toplanmıştır. Işık alçak bulutların arasından suya ve yelkenlere düşer.',
    p2: 'Tuval Washington’daki National Gallery of Art’tadır.'
  },
  {
    id: '75', plate: 'Kalf', title: 'Gümüş Testili Natürmort', artist: 'Willem Kalf', year: '1655–1660', place: 'Rijksmuseum, Amsterdam', src: 'assets/tablolar/75.jpg',
    p1: 'Willem Kalf bu natürmortu 1655 ile 1660 arasında tuvale yaptı. İşlemeli bir gümüş testi, porselen bir kâsenin yanındadır. Kâsede meyve durur. Limon kabuğu masaya sarkar.',
    p2: 'Rijksmuseum tuvali 29 Ekim 1821’de, Amsterdam’da Albertus Jonas Brandt’ın satışından aldı. Bugün de oradadır.'
  },
  {
    id: '76', plate: 'Millais', title: 'Ophelia', artist: 'John Everett Millais', year: '1852', place: 'Tate Britain, Londra', src: 'assets/tablolar/76.jpg',
    p1: 'John Everett Millais bu tuvali 1852’de yaptı. Shakespeare’in Hamlet’inde Ophelia, aklını yitirdikten sonra suda boğulur. Millais onu çiçeklerin arasında, dereye yatmış gösterir. Model Elizabeth Siddal’dir. Pozlar bir küvette verilmiştir.',
    p2: 'Otlar ve çiçekler tek tek işlenmiştir. Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '77', plate: 'Millais', title: 'Mariana', artist: 'John Everett Millais', year: '1851', place: 'Tate Britain, Londra', src: 'assets/tablolar/77.jpg',
    p1: 'Millais bu panoyu 1851’de yağlıboya ile ahşaba yaptı. Mariana, Shakespeare’in Kısasa Kısas’ındaki kadındır. Tennyson onu 1830’daki şiirinde, hendekli bir çiftlikte beklerken anlatır. Millais o şiiri resmeder.',
    p2: 'Kadın belini tutarak gerinir. Vitray, sonbahar yaprakları ve nakış masası odayı doldurur. Pano 1999’dan beri Tate Britain’dedir.'
  },
  {
    id: '78', plate: 'Millais', title: 'Ebeveynlerinin Evinde İsa', artist: 'John Everett Millais', year: '1849–1850', place: 'Tate Britain, Londra', src: 'assets/tablolar/78.jpg',
    p1: 'Millais bu tuvali 1849 ile 1850 arasında yaptı. Çocuk İsa, Yusuf’un marangoz dükkânında elini incitmiştir. Meryem diz çöker. Atölye talaş ve aletlerle doludur. Kraliyet Akademisi’nde sergilendiğinde sert eleştiri aldı. Charles Dickens de yazanlardandı.',
    p2: 'Bu tartışma, Ön-Raffaellocu Kardeşliği birden duyurdu. Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '79', plate: 'Waterhouse', title: 'Shalott Leydisi', artist: 'John William Waterhouse', year: '1888', place: 'Tate Britain, Londra', src: 'assets/tablolar/79.jpg',
    p1: 'John William Waterhouse bu tuvali 1888’de yaptı. Alfred Tennyson’ın 1832 şiirinin sonunu gösterir. Leydi, lanetten sonra kayığa binmiştir. Zincir elindedir, dokuduğu kumaş suya sarkar. Mumlar pruvada yanar.',
    p2: 'Waterhouse aynı kişiyi 1888, 1894 ve 1915’te üç kez resmetti. Bu, kayıktaki 1888 halidir ve Tate Britain’dedir.'
  },
  {
    id: '80', plate: 'Waterhouse', title: 'Hylas ve Nymphalar', artist: 'John William Waterhouse', year: '1896', place: 'Manchester Art Gallery', src: 'assets/tablolar/80.jpg',
    p1: 'Waterhouse bu tuvali 1896’da yaptı. Hylas su ararken naiadlar onu suya çeker. Anlatı Ovidius ve başka eski yazarlardadır. Genç adam testiyi tutar, nymphalar nilüferlerin arasından uzanır.',
    p2: 'Tuval Manchester Art Gallery’dedir.'
  },
  {
    id: '81', plate: 'Hunt', title: 'Uyanan Vicdan', artist: 'William Holman Hunt', year: '1853', place: 'Tate Britain, Londra', src: 'assets/tablolar/81.jpg',
    p1: 'William Holman Hunt bu tuvali 1853’te yaptı. Kadın, bir erkeğin kucağından doğrulur ve pencereye bakar. Oda yeni döşenmiştir. Ayna, kadının baktığı aydınlığı yansıtır.',
    p2: 'Hunt, Ön-Raffaellocu Kardeşliğin kurucularındandı. Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '82', plate: 'Hunt', title: 'Dünyanın Işığı', artist: 'William Holman Hunt', year: '1851–1854', place: 'Keble College, Oxford', src: 'assets/tablolar/82.jpg',
    p1: 'Hunt bu alegoriyi 1851 ile 1854 arasında yaptı. İsa, sarmaşık basmış bir kapıyı çalar. Kapının dışarıdan kolu yoktur. Hunt bunu, ancak içeriden açılan bir zihin diye açıkladı. Yazı, Vahiy 3:20’ye gider. Fener geceyi aydınlatır.',
    p2: 'İlk hali Oxford’da Keble College’tadır ve 1854’te Kraliyet Akademisi’nde sergilenmiştir. 1851–1856 arasında daha küçük bir hali Manchester’dadır. 1900–1904’te yaptığı büyük tekrarı Londra’da St Paul’s Katedrali’ndedir.'
  },
  {
    id: '83', plate: 'Hunt', title: 'Günah Keçisi', artist: 'William Holman Hunt', year: '1854–1856', place: 'Lady Lever Art Gallery, Port Sunlight', src: 'assets/tablolar/83.jpg',
    p1: 'Hunt bu keçiyi 1854 ile 1856 arasında resmetti. Levililer’deki günah keçisidir. Kefaret gününde boynuzuna kırmızı bir bez bağlanır ve toplumun günahıyla çöle salınır. Hunt işe Lut Gölü kıyısında, Oosdoom’da başladı ve Londra’daki atölyesinde bitirdi.',
    p2: 'İki hali vardır. Buradaki büyük ve solgun keçi Lady Lever Art Gallery’dedir. Manchester Art Gallery’deki küçük halde gökkuşağı vardır. O, büyük halin hazırlığı diye anlatılır.'
  },
  {
    id: '84', plate: 'Rossetti', title: 'Beata Beatrix', artist: 'Dante Gabriel Rossetti', year: '1864–1870', place: 'Tate Britain, Londra', src: 'assets/tablolar/84.jpg',
    p1: 'Dante Gabriel Rossetti bu konuyu birkaç kez yaptı. İlk hali tuval üzerine yağlıboyadır ve 1870’te tamamlanmıştır. Beatrice, Dante’nin Vita Nuova’sında ölüm anındadır. Gözleri kapalıdır. Bir güvercin, kucağına gelincik bırakır.',
    p2: 'Rossetti’nin eşi Elizabeth Siddal 1862’de ölmüştü. Beatrice’in yüzü onunla ilişkilendirilir. İlk hali bugün Tate Britain’dedir.'
  },
  {
    id: '85', plate: 'Rossetti', title: 'Proserpina', artist: 'Dante Gabriel Rossetti', year: '1874', place: 'Tate Britain, Londra', src: 'assets/tablolar/85.jpg',
    p1: 'Rossetti bu tuvali 1874’te yaptı. Proserpina elinde narı tutar. Nar, yeraltı dünyasında kalan lokmadır. Model Jane Morris’tir. Rossetti aynı konuyu 1871’den 1882’deki ölümüne kadar en az sekiz kez tekrarladı.',
    p2: 'Erken haller Charles Augustus Howell’e söz verilmişti. 1874 tarihli bu tuval Tate Britain’dedir.'
  },
  {
    id: '86', plate: 'Burne-Jones', title: 'Merlin’in Büyülenmesi', artist: 'Edward Burne-Jones', year: '1872–1877', place: 'Lady Lever Art Gallery, Port Sunlight', src: 'assets/tablolar/86.jpg',
    p1: 'Edward Burne-Jones bu tuvali 1872 ile 1877 arasında yaptı. Nimue büyü kitabını okur. Merlin bir alıç çalısının içinde, kıpırdayamaz. Sipariş Liverpool’lu armatör Frederick Richards Leyland’dandı. Nimue’nin başında model Maria Zambaco’dur.',
    p2: 'Tablo ilk kez 1877’de, Londra’da Grosvenor Gallery’nin açılış sergisinde gösterildi. Lord Leverhulme onu 1918’de aldı. Bugün Lady Lever Art Gallery’dedir.'
  },
  {
    id: '87', plate: 'Burne-Jones', title: 'Kral Cophetua ve Dilenci Kız', artist: 'Edward Burne-Jones', year: '1884', place: 'Tate Britain, Londra', src: 'assets/tablolar/87.jpg',
    p1: 'Burne-Jones bu tuvali 1884’te yaptı. Kral Cophetua, dilenci Penelophon’a ilk bakışta tutulur. Kral aşağıda oturur, kız yukarıda durur. Burne-Jones hikâyeyi Thomas Percy’nin 1765’te yayımladığı eski bir baladdan ve Tennyson’ın kısa şiirinden biliyordu.',
    p2: 'Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '88', plate: 'Leighton', title: 'Alevli Haziran', artist: 'Frederic Leighton', year: '1895', place: 'Museo de Arte de Ponce', src: 'assets/tablolar/88.jpg',
    p1: 'Frederic Leighton bu tuvali 1895’te yaptı. Kare tuvalin kenarı 47 inçtir, yaklaşık 120 santimetre. Uyuyan kadın turuncu bir kumaşa sarınmıştır. Deniz, sağdaki sütunun ardında görünür.',
    p2: 'Tablo 1930’larda gözden kayboldu ve 1960’larda yeniden bulundu. Açık artırmada düşük rezerv fiyatına bile alıcı çıkmadı. Hemen ardından Porto Riko’daki Museo de Arte de Ponce onu satın aldı. Bugün oradadır.'
  },
  {
    id: '89', plate: 'Leighton', title: 'Psyche’nin Yıkanışı', artist: 'Frederic Leighton', year: '1890', place: 'Tate Britain, Londra', src: 'assets/tablolar/89.jpg',
    p1: 'Frederic Leighton bu tuvali 1890’da ilk kez sergiledi. Psyche havuzun kenarında durur, beyaz örtüsünü tutar ve sudaki yansımasına bakar.',
    p2: 'Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '90', plate: 'Alma-Tadema', title: 'İlkbahar', artist: 'Lawrence Alma-Tadema', year: '1894', place: 'J. Paul Getty Museum, Los Angeles', src: 'assets/tablolar/90.jpg',
    p1: 'Lawrence Alma-Tadema bu tuvali 1894’te yaptı. Çocuklar ve gençler çiçek taşır, mermer bir geçitten iner. Alma-Tadema, Viktorya döneminde 1 Mayıs’ta çiçek toplama âdetini bir Roma bahar bayramına bağlar. Ayrıntılar Cerealia, Floralia ya da Ambarvalia’dan tek birine uymaz.',
    p2: 'Tuval 1972’den beri Los Angeles’taki J. Paul Getty Museum’dadır.'
  },
  {
    id: '91', plate: 'Alma-Tadema', title: 'Heliogabalus’un Gülleri', artist: 'Lawrence Alma-Tadema', year: '1888', place: 'Özel koleksiyon', src: 'assets/tablolar/91.jpg',
    p1: 'Alma-Tadema bu tuvali 1888’de yaptı. Genç Roma imparatoru Elagabalus bir şölen verir. Öndeki konuklar gül yığınının içinde kalır. Elagabalus arkada, sedirde uzanır. Tablo, Heliogabalus adıyla anılır.',
    p2: 'Tuval özel bir koleksiyondadır.'
  },
  {
    id: '92', plate: 'Brown', title: 'İngiltere’nin Sonu', artist: 'Ford Madox Brown', year: '1855', place: 'Birmingham Museum and Art Gallery', src: 'assets/tablolar/92.jpg',
    p1: 'Ford Madox Brown bu panoyu 1855’te yaptı. Biçimi ovaldir. İki göçmen ve bebekleri, İngiltere’den Avustralya’ya gitmek üzere gemidedir. Rüzgâr pelerini savurur. Arkada beyaz yarlar kalır.',
    p2: 'Pano Birmingham Museum and Art Gallery’dedir.'
  },
  {
    id: '93', plate: 'Brown', title: 'İş', artist: 'Ford Madox Brown', year: '1852–1865', place: 'Manchester Art Gallery', src: 'assets/tablolar/93.jpg',
    p1: 'Ford Madox Brown bu sahneye 1852’de başladı ve büyük halini 1865’te bitirdi. Hampstead’de bir sokak kazılır. İşçiler, atlar, çiçek satanlar ve kenarda duran düşünürler aynı kaldırımdadır. Brown, resmi 1865’te kendi sergisinde gösterdi ve uzun bir katalog yazdı.',
    p2: 'İki hali vardır. 1863’te biten küçük hali Birmingham Museum and Art Gallery’dedir. Büyük hali Manchester Art Gallery’dedir. Siparişi Thomas Plint vermişti. Plint, tablo bitmeden öldü.'
  },
  {
    id: '94', plate: 'Frith', title: 'Derby Günü', artist: 'William Powell Frith', year: '1856–1858', place: 'Tate Britain, Londra', src: 'assets/tablolar/94.jpg',
    p1: 'William Powell Frith bu kalabalığı 1856’dan 1858’e, on beş ayda yaptı. Epsom’da Derby günüdür. Çadırlar, akrobatlar, bahisçiler ve seyirciler pistin kenarını doldurur. Atlar uzakta, küçük kalır.',
    p2: 'Asıl tuval Tate Britain’dedir. Yıllar sonra yaptığı bir tekrarı Manchester Art Gallery’dedir.'
  },
  {
    id: '95', plate: 'Whistler', title: 'Gri ve Siyah Düzenleme No. 1', artist: 'James McNeill Whistler', year: '1871', place: 'Musée d’Orsay, Paris', src: 'assets/tablolar/95.jpg',
    p1: 'James McNeill Whistler bu tuvali 1871’de yaptı. Oturan kadın annesi Anna McNeill Whistler’dır. Profilde, ayakları bir tabureye basar. Gri duvar, siyah elbise ve çerçevedeki bir gravür sade bir düzen kurar. Halk arasında Whistler’ın Annesi diye anılır.',
    p2: 'Fransız devleti tuvali 1891’de satın aldı. Bugün Paris’te Musée d’Orsay’dedir. Çerçeve Whistler’ın kendi tasarımıdır.'
  },
  {
    id: '96', plate: 'Sargent', title: 'Karanfil, Zambak, Zambak, Gül', artist: 'John Singer Sargent', year: '1885–1886', place: 'Tate Britain, Londra', src: 'assets/tablolar/96.jpg',
    p1: 'John Singer Sargent bu tuvali 1885 ile 1886 arasında yaptı. İki çocuk akşam olurken kâğıt fener yakar. Pembe güller, sarı karanfiller ve arkada beyaz zambaklar vardır. Soldaki Dolly on bir, sağdaki Polly yedi yaşındaydı. İllüstratör Frederick Barnard’ın kızlarıdır.',
    p2: 'Sargent önce başka bir çocukla başlamış, sonra bu iki sarı saçlı kızı seçmişti. Tuval bugün Tate Britain’dedir.'
  },
  {
    id: '97', plate: 'Landseer', title: 'Vadinin Hükümdarı', artist: 'Edwin Landseer', year: '1851', place: 'Scottish National Gallery, Edinburgh', src: 'assets/tablolar/97.png',
    p1: 'Edwin Landseer bu geyiği 1851’de tuvale yaptı. Westminster Sarayı’na asılmak üzere üç panoluk bir dizi için ısmarlanmıştı. Geyik bir yamacın üstünde durur. 19. yüzyılda çelik gravürlerle çok yayıldı, sonra reklamda kullanıldı.',
    p2: 'National Galleries of Scotland tuvali 2017’de satın aldı. Bugün Edinburgh’daki Scottish National Gallery’de asılıdır. Yayla manzarası açıktır. Geyikin nereden çalışıldığı ise tartışmalıdır.'
  },
  {
    id: '98', plate: 'Thompson', title: 'Yoklama', artist: 'Elizabeth Thompson', year: '1874', place: 'Kraliyet Koleksiyonu', src: 'assets/tablolar/98.jpg',
    p1: 'Elizabeth Thompson bu tuvali 1874’te yaptı. Tam adı, Bir Çarpışmadan Sonra Yoklama, Kırım’dır. Grenadier Muhafızları karda sıraya dizilmiştir. Bir er yere yığılır. Atlı bir subay bakar, bir çavuş deftere işaret koyar. Thompson sonra Lady Butler diye anıldı.',
    p2: 'Sahne, 1854’teki Inkerman’dan sonraymış gibi okundu. Thompson daha genel bir Kırım anı amaçlamıştı. Tuval Kraliyet Koleksiyonu’ndadır.'
  },
  {
    id: '99', plate: 'Hughes', title: 'Nisan Aşkı', artist: 'Arthur Hughes', year: '1855–1856', place: 'Tate Britain, Londra', src: 'assets/tablolar/99.jpg',
    p1: 'Arthur Hughes bu tuvali 1855 ile 1856 arasında yaptı. Genç kadın sarmaşık kaplı bir kapıda durur. Mor entari ve ince bir şal giyer. Omzunun ardında bir erkeğin şapkası seçilir. Taşların üstüne çiçek yaprakları dökülmüştür.',
    p2: 'Tablo 1856’da Kraliyet Akademisi’nde sergilendi. Bugün Tate Britain’dedir.'
  },
  {
    id: '100', plate: 'Blair Leighton', title: 'Takdis', artist: 'Edmund Blair Leighton', year: '1901', place: 'Özel koleksiyon', src: 'assets/tablolar/100.jpg',
    p1: 'Edmund Blair Leighton bu tuvali 1901’de yaptı. Genç bir kraliçe, diz çökmüş bir gencin omzuna kılıç koyar. Arkada tanıklar durur. Belirli bir tarihsel tören belgelenmemiştir. Sahnede bir kral yoktur.',
    p2: 'Tuval özel bir koleksiyondadır.'
  }
];
