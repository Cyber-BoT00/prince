import { McqItem, SubjectMeta, SubjectSlug } from "@/lib/gameRules";

export interface QuestionPassage {
  passageId: string;
  heading: string;
  text: string;
  lang: "hi-IN" | "en-US";
  rangeLabel: string;
}

/**
 * PDF के अनुसार प्रत्येक 5-प्रश्न ब्लॉक के लिए एलाइन किए गए संदर्भ अनुच्छेद।
 * Key प्रारूप: `${subject}-${blockIndex}` (जहाँ blockIndex 1 से शुरू होता है: 1–5, 6–10, 11–15, ...)
 */
const PDF_ALIGNED_PASSAGES: Record<string, string> = {
  // ================= हिन्दी (किसलय भाग-1 एवं व्याकरण) =================
  "hindi-1":
    "कवि रामनरेश त्रिपाठी द्वारा रचित कविता 'अरमान' में मातृभूमि और दीन-दुखियों की सेवा का हार्दिक संकल्प व्यक्त किया गया है। कवि कहते हैं कि हमारा यही अरमान (अभिलाषा) है कि हम कुछ करके दिखाएँ और मरकर भी अपने महान कर्मों से अमर हो जाएँ। हम जो लोग गरीब और बेसहारा हैं, उन्हें प्रेम से गले लगाएँगे और अपना तन-मन देश तथा समाज के हित में समर्पित करेंगे।",
  "hindi-2":
    "कविता के अगले भाग में कवि आह्वान करते हैं कि जो लोग अज्ञानता और निराशा के 'अंधेरे घर' में हैं तथा अपनी ही नजर में अपना महत्व भूल चुके हैं, हम उनके जीवन में 'उद्यम' (परिश्रम) का दीप जलाएँगे। हम आजादी और प्रगति के दीवाने हैं, हमें कोई रोके नहीं; हम आलस्य त्यागकर निरंतर आगे बढ़ने का संदेश देते हैं।",
  "hindi-3":
    "कवि संकल्प लेते हैं कि जो लोग अभाव, गरीबी और पीड़ा से ग्रस्त हैं, हम उन्हें सुखी बनाएँगे। कवि याद दिलाते हैं कि हम उन सच्चे वीरों की संतान हैं जो अपनी धुन के पक्के थे, और अज्ञानता में स्वयं की शक्ति को भूल चुके लोगों में आत्मसम्मान और उत्साह जगाएँगे।",
  "hindi-4":
    "द्विवेदी युग की राष्ट्रीय-सांस्कृतिक धारा के कवि रामनरेश त्रिपाठी की कविता 'अरमान' विद्यार्थियों को स्वार्थ से ऊपर उठकर संवेदनशीलता व राष्ट्रसेवा की प्रेरणा देती है, जहाँ नश्वर शरीर के अंत के बाद भी यश के रूप में अमर रहने का भाव है। वहीं अध्याय 2 'असली चित्र' में सम्राट अकबर के बुद्धिमान मंत्री बीरबल की चतुराई व न्यायप्रियता की प्रसिद्ध लोककथा वर्णित है।",
  "hindi-5":
    "एक चित्रकार ने एक कंजूस सेठ का चित्र बनाया, किंतु सेठ ने पारिश्रमिक न देने के लोभ में हर बार कोई न कोई कमी निकाल दी। चित्रकार ने सेठ के कई चित्र बार-बार सुधार कर बनाए, फिर भी सेठ संतुष्ट न हुआ; अंततः चित्रकार न्याय पाने बादशाह अकबर के दरबार में पहुँचा, जहाँ बीरबल ने उसे सेठ के सामने दर्पण (आईना) ले जाने की युक्ति सुझाई।",
  "hindi-6":
    "जब चित्रकार ने दर्पण सामने रखकर कहा कि आज आपका बिल्कुल असली चित्र बना है, तो दर्पण में अपना वास्तविक चेहरा देखकर सेठ को सच्चाई स्वीकार करनी पड़ी—क्योंकि यदि वह दर्पण के प्रतिबिंब को भी गलत बताता, तो स्वयं अपनी ही शक्ल और सच्चाई को झूठा मान रहा होता। इस कथा से शिक्षा मिलती है कि किसी परिश्रमी व्यक्ति का हक (पारिश्रमिक) नहीं मारना चाहिए।",
  "hindi-7":
    "बीरबल की यह संवादपरक नीति-कथा दर्शाती है कि बिना कठोर दंड दिए केवल मनोवैज्ञानिक सूझबूझ से शोषक और लोभी व्यक्ति को अपनी भूल स्वीकार करने पर विवश किया जा सकता है। 'असली चित्र' शीर्षक एक ओर दर्पण में दिखते वास्तविक रूप और दूसरी ओर सेठ के लोभी स्वभाव के उजागर होने को दर्शाता है।",
  "hindi-8":
    "बिहार के प्रसिद्ध कवि आरसी प्रसाद सिंह की कविता 'चिड़िया' प्रकृति के उन्मुक्त वातावरण में विचरण करने वाले पक्षी के स्वतंत्र जीवन का चित्रण करती है। चिड़िया किसी सोने के पिंजरे के बजाय खुले नीले आकाश में उड़ना पसंद करती है, बहती नदी या झरने का निर्मल जल पीकर प्यास बुझाती है और पेड़ों के फल व खेतों के दाने चुगकर भोजन पाती है।",
  "hindi-9":
    "चिड़िया (खग/विहग) मनुष्य के स्वार्थी स्वभाव की तरह कल के लिए धन-संपत्ति का संचय नहीं करती, बल्कि आज के श्रम में संतुष्ट रहकर वन-उपवन में गीत गाती है जिससे वातावरण आनंदमय व जीवंत हो उठता है। वह सांसारिक मोह-माया के 'बंदीगृह' में अपना घर न बाँधकर प्रकृति के खुले आँगन में निर्मल जीवन जीती है।",
  "hindi-10":
    "सरल, लयात्मक व गेय खड़ीबोली में कवि संसार को 'बंदीगृह' बताते हैं क्योंकि मनुष्य लोभ, ईर्ष्या और संग्रह की जंजीरों में स्वयं को कैद कर लेता है। पीपल की डाली पर बैठी मुक्त चेतना की प्रतीक चिड़िया केवल भूख भर दाना चुगकर अपरिग्रह, संतोष और प्रकृति के साथ सामंजस्य बनाकर जीने का संदेश देती है।",
  "hindi-11":
    "विश्व प्रसिद्ध भारतीय हॉकी खिलाड़ी मेजर ध्यानचंद का जन्म उत्तर प्रदेश के प्रयागराज (इलाहाबाद) में 29 अगस्त को हुआ था, जिसे भारत में 'राष्ट्रीय खेल दिवस' के रूप में मनाया जाता है। 16 वर्ष की आयु में भारतीय सेना में सिपाही के रूप में भर्ती होकर उन्होंने हॉकी खेलना शुरू किया और 1936 के बर्लिन ओलंपिक में जर्मनी को पराजित कर इतिहास रचा।",
  "hindi-12":
    "ध्यान सिंह दिन भर की सैन्य ड्यूटी के बाद रात में चाँद की रोशनी में घंटों अभ्यास करते थे, इसी कारण साथियों ने उनका नाम 'ध्यानचंद' रखा। उनके खेल की बदौलत भारत ने 1928, 1932 और 1936 में लगातार तीन ओलंपिक स्वर्ण पदक जीते। हिटलर ने उन्हें जर्मन सेना में उच्च पद का प्रस्ताव दिया, हॉलैंड में उनकी स्टिक में चुंबक होने के संदेह पर जाँच हुई तथा एक मैच में उनके कहने पर गोलपोस्ट नापने पर चौड़ाई कम निकली।",
  "hindi-13":
    "जर्मन शासक हिटलर द्वारा जर्मन सेना में उच्च पद (मार्शल) दिए जाने के प्रस्ताव को ध्यानचंद ने यह कहकर ठुकरा दिया कि 'मैंने भारत का नमक खाया है, मैं भारत के लिए ही खेलूँगा।' 1936 के बर्लिन फाइनल में गीले मैदान पर फिसलन के कारण उन्होंने नंगे पाँव खेला, सिर पर चोट लगने पर भी पट्टी बाँधकर गोल से जवाब दिया और 1956 में भारत सरकार ने उन्हें पद्म भूषण से अलंकृत किया।",
  "hindi-14":
    "कहानीकार सुदर्शन की प्रसिद्ध कहानी 'हार की जीत' में गाँव से बाहर एक छोटे मंदिर में रहने वाले बाबा भारती और उनके प्रिय घोड़े 'सुल्तान' का वर्णन है। बाबा भारती को सुल्तान से वैसा ही स्नेह था जैसे माँ को अपने बेटे से और किसान को अपने लहलहाते खेत से होता है। उस इलाके का कुख्यात डाकू खड़क सिंह सुल्तान की कीर्ति सुनकर उसे देखने मंदिर आया।",
  "hindi-15":
    "सुल्तान की अद्भुत चाल देखकर खड़क सिंह ने कहा—'बाबा जी, यह घोड़ा आपके पास न रहने दूँगा।' एक दिन उसने अपाहिज का वेश धारण कर छल से सुल्तान को छीन लिया। जाते समय बाबा भारती ने केवल इतनी प्रार्थना की कि इस घटना को किसी के सामने प्रकट न करना, अन्यथा लोग दीन-दुखियों पर विश्वास करना छोड़ देंगे। यह सुनकर खड़क सिंह का हृदय पिघल गया और उसने रात में चुपचाप सुल्तान को अस्तबल में बाँध दिया।",
  "hindi-16":
    "आदर्शोन्मुख यथार्थवादी कथाकार सुदर्शन ने दिखाया है कि बाबा भारती की करुणा ने खड़क सिंह के भीतर यह भाव जगाया कि 'बाबा भारती मनुष्य नहीं, देवता हैं।' अस्तबल में स्वामी के पैरों की चाप पहचानकर सुल्तान का हिनहिनाना और बाबा भारती का वात्सल्य से लिपटकर यह कहना कि 'अब कोई दीन-दुखियों की सहायता से मुँह न मोड़ेगा', मानवीय संवेदना की विजय को सिद्ध करता है।",
  "hindi-17":
    "बिहार के बेतिया (पश्चिम चंपारण) में जन्मे कवि गोपाल सिंह 'नेपाली' स्पष्ट करते हैं कि जब नवयुवक साहस, नवीन कल्पना और कर्मठता के साथ आगे बढ़ते हैं, तभी पुरानी जंजीरें टूटती हैं और नए राष्ट्र का निर्माण (सृजन) होता है। अपने कर्मों, त्याग और सृजनशीलता से देश का गौरव बढ़ाना ही सच्ची स्वदेश-वंदना है।",
  "hindi-18":
    "स्वतंत्रता के पश्चात नवजागरण और आत्मनिर्भरता की चेतना जगाते हुए यह उद्बोधन गीत संदेश देता है कि कल्पना के साथ संकल्प और परिश्रम जुड़ने पर ही वह यथार्थ बनती है। केवल आँसू बहाने (अश्रु-धार) से गुलामी व पिछड़ेपन की जंजीरें नहीं टूटतीं, बल्कि पौरुष और संघर्ष से जीर्ण-शीर्ण रूढ़ियों का अंत कर समतामूलक नवसमाज का निर्माण होता है।",
  "hindi-19":
    "दक्षिण अफ्रीका की प्रिटोरिया जेल में सत्याग्रह आंदोलन के दौरान कारावास भोगते हुए महात्मा गांधी ने अपने पुत्र मणिलाल गांधी को यह ऐतिहासिक पत्र लिखा। जेल नियमों के अनुसार उन्हें महीने में केवल एक पत्र लिखने और एक पत्र पाने की अनुमति थी। इस पत्र में उन्होंने अपनी बीमार पत्नी कस्तूरबा गांधी और छोटे भाइयों की सेवा करने तथा मातृभाषा गुजराती के साथ अंग्रेजी व संस्कृत-हिन्दी सीखने का निर्देश दिया।",
  "hindi-20":
    "गांधीजी ने पुत्र को समझाया कि सच्ची शिक्षा का उद्देश्य केवल नौकरी पाना नहीं, बल्कि चरित्र निर्माण, कर्तव्य बोध, सादगी, आत्मसंयम और श्रम की गरिमा को अपनाना है। उन्होंने दैनिक खर्च का पाई-पाई हिसाब रखने, जेल यात्रा को देश व सत्य के गौरवपूर्ण कर्तव्य के रूप में देखने तथा प्रातःकाल उठकर ईश्वर प्रार्थना व नियमपूर्वक अध्ययन करने की प्रेरणा दी।",
  "hindi-21":
    "पत्र-साहित्य की इस उत्कृष्ट कृति में गांधीजी ने स्पष्ट किया कि अक्षर ज्ञान केवल एक साधन है, जबकि सच्ची शिक्षा मनुष्य को नैतिक और स्वावलंबी बनाती है। भविष्य में देशसेवा करने वाले व्यक्ति को अपरिग्रह व संतोष के साथ गरीबी में भी आनंदपूर्वक जीना सीखना चाहिए और एक निश्चित आयु के बाद आमोद-प्रमोद छोड़कर जीवन के गंभीर उत्तरदायित्व सँभालने चाहिए।",
  "hindi-22":
    "मुंशी प्रेमचंद की मार्मिक कहानी 'मंत्र' में शहर के प्रसिद्ध डॉक्टर चड्ढा और गाँव के वृद्ध भगत के चरित्रों का चित्रण है। डॉ. चड्ढा ने अपने गोल्फ खेलने के समय के कारण भगत के गंभीर रूप से बीमार इकलौते बेटे को देखने से मना कर दिया था, जिससे उसकी मृत्यु हो गई। उधर डॉ. चड्ढा के इकलौते पुत्र कैलाश को विषैले साँपों को पालने और नचाने का शौक था, जबकि बूढ़े भगत साँप का विष उतारने की कला में निपुण थे।",
  "hindi-23":
    "कैलाश के जन्मदिन पर साँप के डस लेने से जब डॉक्टरों ने जवाब दे दिया, तब भगत के मन में पहले डॉ. चड्ढा की निष्ठुरता याद आई। किंतु मानवीय करुणा और कर्तव्य भावना के वशीभूत होकर भगत आधी रात को पहुँचा, कैलाश के प्राण बचाए और डॉ. चड्डा द्वारा दिए जा रहे नोटों की गड्डी को ठुकराकर चला गया। डॉ. चड्डा ने स्वीकार किया कि भगत ने उन्हें निस्वार्थ सेवा और जीव-रक्षा का वह 'मंत्र' दे दिया जो किसी किताब में नहीं था।",
  "hindi-24":
    "किसलय भाग-1 के उत्तरवर्ती पाठों में बिहार की गौरवशाली सांस्कृतिक विरासत—वैशाली (कुंडग्राम में महावीर जन्म एवं प्राचीनतम लिच्छवि गणराज्य), नालंदा विश्वविद्यालय, सूर्य उपासना के महापर्व छठ—के साथ-साथ वर्षा (पावस) ऋतु, वृक्षों के महत्व, कबीर-रहीम की नीति दोहों और लोककथाओं के माध्यम से नैतिक व तार्किक विवेक का विकास किया गया है।",
  "hindi-25":
    "हिन्दी भाषा की लिपि देवनागरी है। भाषा की सबसे छोटी इकाई जिसके और टुकड़े नहीं किए जा सकते, वर्ण (ध्वनि) कहलाती है। हिन्दी वर्णमाला में 11 स्वर तथा 25 स्पर्श व्यंजन (क से म तक) होते हैं। 'क' वर्ग का उच्चारण कंठ से और 'प' वर्ग का ओष्ठ से होता है। वर्णों के सार्थक समूह से शब्द बनते हैं तथा किसी व्यक्ति, वस्तु, स्थान या भाव के नाम को संज्ञा कहते हैं।",
  "hindi-26":
    "जातिवाचक संज्ञा संपूर्ण जाति का बोध कराती है, जबकि भाववाचक संज्ञा (बुढ़ापा, मिठास) गुण-दशा व समूहवाचक संज्ञा (सेना, कक्षा) समूह का बोध कराती है। संज्ञा के स्थान पर प्रयुक्त होने वाले सर्वनाम के छह भेद होते हैं, और लिंग-वचन, पर्यायवाची, विलोम व अनेक शब्दों के लिए एक शब्द भाषा को समृद्ध बनाते हैं।",
  "hindi-27":
    "संज्ञा या सर्वनाम की विशेषता बताने वाले शब्द विशेषण (गुणवाचक, परिमाणवाचक) कहलाते हैं। कर्म के आधार पर क्रिया के दो भेद—सकर्मक व अकर्मक—होते हैं। क्रिया के समय को काल कहते हैं और संज्ञा-सर्वनाम का संबंध क्रिया से जोड़ने वाले 8 कारक होते हैं। शब्द से पूर्व जुड़ने वाले शब्दांश उपसर्ग तथा अंत में जुड़ने वाले प्रत्यय कहलाते हैं।",
  "hindi-28":
    "मुहावरों में 'आँखों का तारा होना' अत्यंत प्रिय होना तथा 'नौ दो ग्यारह होना' भाग जाना दर्शाता है। जिसके आने की तिथि निश्चित न हो वह अतिथि है, शुद्ध वर्तनी 'आशीर्वाद' है, और वाक्य के पूर्ण होने पर अंत में पूर्ण विराम लगाया जाता है।",
  "hindi-29":
    "दो निकटवर्ती वर्णों के मेल से उत्पन्न विकार को संधि (दीर्घ, गुण, वृद्धि, विसर्ग आदि) तथा दो या अधिक पदों के संक्षिप्त मेल को समास (तत्पुरुष, द्विगु, द्वंद्व, बहुव्रीहि) कहते हैं। अविकारी शब्दों (अव्यय) का रूप नहीं बदलता, वर्णों की आवृत्ति से अनुप्रास अलंकार बनता है, तथा प्रधानाध्यापक को लिखा आवेदन-पत्र औपचारिक पत्र होता है।",
  "hindi-30":
    "संधि-समास, वाक्य शुद्धि, श्रुतिसम भिन्नार्थक शब्द ('अनल-अनिल', 'दिन-दीन'), लोकोक्तियाँ ('अधजल गगरी छलकत जाए', 'ऊँट के मुँह में जीरा'), वात्सल्य रस तथा निबंध की प्रस्तावना/भूमिका व्याकरण व रचना के प्रमुख अंग हैं।",

  // ================= अंग्रेजी (Radiance Part-1 & Grammar) =================
  "english-1":
    'In the poem "My Mother" by Ann Taylor, the poet recalls how a mother watches her infant sleep sweetly in the cradle and weeps while nursing the child with deep affection during sickness. When the mother grows old and frail, the child promises to serve, support, and soothe her pain with gratitude, reflecting sacred filial duty.',
  "english-2":
    'Ann Taylor\'s poem "My Mother" celebrates a mother\'s unconditional love, patience, and self-sacrifice—gently soothing pain and reminding children of their sacred duty of gratitude toward elderly parents. Lesson 2 introduces Sham, a rich boy who enjoyed plenty of delicious food at home yet lost his appetite.',
  "english-3":
    'Sham was a rich boy who sat idle all day without any physical exercise, causing him to lose his appetite despite having delicious food at home. One day, while chasing a butterfly, he lost his way in a dense forest. Hungry and tired, he met a poor woodcutter\'s family who shared coarse chapatis and simple vegetables, which tasted like a royal feast because physical exertion had awakened genuine hunger—proving that "hunger is the best sauce."',
  "english-4":
    'Walking miles in the forest awakened genuine appetite (natural hunger) in Sham, making coarse chapatis and dal taste like a royal banquet. Returning home, he adopted daily physical work and active games, proving that physical labour brings good health and that "hunger is the best sauce."',
  "english-5":
    'Born on 28 September 1929 in Indore, Lata Mangeshkar received her earliest music training from her father, Pandit Deenanath Mangeshkar. At age thirteen, after her father\'s death, she shouldered the responsibility of supporting her family. Singing barefoot out of deep reverence for music, she recorded thousands of songs in over thirty-six languages, moved Pandit Nehru to tears with "Aye Mere Watan Ke Logon", and received the Dadasaheb Phalke Award (1989) and Bharat Ratna (2001).',
  "english-6":
    'At the tender age of thirteen, after her father\'s untimely death, Lata Mangeshkar took on the responsibility of supporting her family. Singing barefoot out of deep reverence for music as sacred worship, she recorded songs in over thirty-six languages and received the Dadasaheb Phalke Award in 1989, inspiring students through humility and perseverance.',
  "english-7":
    'Animals communicate food, danger, and territory through sounds, movements, and scents. Honeybees perform a "waggle dance" to show the direction and distance of nectar; ants follow chemical scent trails (pheromones); dogs wag their tails in joy; birds give sharp alarm calls; and dolphins use underwater clicks and whistles.',
  "english-8":
    'Sarojini Naidu, fondly called "The Nightingale of India", portrays bangle-sellers carrying "lustrous tokens of radiant lives" to the temple fair. The colours symbolize stages of an Indian woman\'s life: silver and blue like mountain mist for maidens, sunlit corn yellow and marriage-fire red for brides, and purple and gold-flecked grey for faithful middle-aged mothers.',
  "english-9":
    'The shifting hues of bangles symbolize youthful dreams, bridal passion, and mature wisdom. Lesson 6 profiles Indian badminton champion Saina Nehwal, born in Hisar (Haryana), who was encouraged by her parents (both former players) and won India\'s first Olympic badminton medal—a Bronze at London 2012.',
  "english-10":
    'Born in Hisar (Haryana), badminton star Saina Nehwal was encouraged by her parents, both former players, and trained rigorously under coach Pullela Gopichand in Hyderabad. She won India\'s first Olympic badminton medal (Bronze) at London 2012 and reached World No. 1 in 2015. Lesson 7 celebrates a mother\'s constant, unconditional love through both triumph and failure.',
  "english-11":
    'Training rigorously under coach Pullela Gopichand in Hyderabad, Saina Nehwal became the first Indian woman shuttler to reach World No. 1 in 2015, inspiring young girls across India. Lesson 7, "A Mother\'s Love", highlights a mother\'s selfless devotion, forgiving mistakes and comforting her child in both triumph and failure.',
  "english-12":
    'Madhubani (Mithila) painting originated in Bihar\'s Mithila region, traditionally painted on mud walls and floors by village women using bamboo twigs, matchsticks, fingers, and natural colours from turmeric, indigo, flowers, and rice paste. Depicting nature, weddings, and Ramayana scenes inside double-line borders with no empty spaces, the art shifted to paper during the 1960s drought and won global fame through Padma Shri artists like Sita Devi and Jagdamba Devi.',
  "english-13":
    'In R. W. Emerson\'s fable poem "The Mountain and the Squirrel", when the proud mountain calls the squirrel "Little Prig", the squirrel wisely replies that "talents differ; all is well and wisely put"—if it cannot carry forests, neither can the mountain crack a nut. William Blake\'s "Laughing Song" personifies green woods, streams, and hills laughing with joyful children, while prose lessons teach empathy toward the blind, elderly, and needy.',
  "english-14":
    'Vocabulary building in Radiance Part-1 covers synonyms (brave–courageous, enormous–huge), antonyms (ancient–modern, victory–defeat, generous–selfish), accurate spellings (beautiful, environment), one-word substitutions (poet, library, patriot, biography), irregular plurals (children, teeth, leaves, oxen), gender pairs (nephew–niece), homophones (peace/piece), prefixes (dishonest), and everyday idioms.',
  "english-15":
    'Nouns name specific places (Patna), qualities (honesty), groups (team), or materials (gold). Articles follow pronunciation sounds: "an apple", "an honest man", "a university", and "the Ganga". Adjectives form comparative and superlative degrees (tall–taller–tallest; good–better–best), while prepositions (under, at, on) and conjunctions (but) connect words and clauses accurately.',
  "english-16":
    'Simple Present expresses universal truths and habits; Present Continuous shows ongoing action; Simple Past and Present Perfect mark completed actions. Prepositions distinguish "between" (two) vs "among" (many), "into" (motion), and "since" (point of time) vs "for" (duration). Modals (may, should, can) express permission, duty, and ability, while singular subjects take singular verbs.',
  "english-17":
    'In Passive Voice, the object becomes the subject (e.g., "A letter is written by Ram"). In Indirect Speech, pronouns and past tenses shift unless stating a universal truth. Positive statements take negative question tags ("aren\'t you?"), "senior" takes "to", "One of" takes a plural noun with a singular verb, and formal school applications conclude with "Yours obediently".',
  "english-18":
    'A word\'s part of speech depends on function: "fast" is an adjective in "fast runner" and an adverb in "runs fast". Past Perfect marks the earlier of two past actions; correlative "No sooner... than", "prefer... to", uncountable singular "scenery", imperative passive ("Let the door be opened"), and formal Notice writing complete the Class 6 English syllabus.',

  // ================= गणित (Mathematics - वर्ग 6 SCERT) =================
  "maths-1":
    "अध्याय 1 (संख्याओं की समझ) में भारतीय व अंतर्राष्ट्रीय संख्यांकन पद्धति (1 लाख = 10 दस हजार, 1 मिलियन = 10 लाख), सबसे बड़ी व सबसे छोटी संख्या, स्थानीय मान और रोमन अंक (L = 50, XL = 40) का अभ्यास किया जाता है।",
  "maths-2":
    "अध्याय 1 में अंकों से संख्या बनाना, निकटतम सैकड़े तक सन्निकटन, इकाई रूपांतरण (1 किमी = 10,00,000 मिमी, लीटर व मिलीलीटर) और रोमन संख्यांकों (XCIV = 94) व अंतर्राष्ट्रीय संख्या शब्दों को समझाया जाता है।",
  "maths-3":
    "अध्याय 1 व 2 में स्थानीय मान का अंतर, धारिता के प्रश्न तथा पूर्ण संख्याओं (0 से प्रारंभ) की परवर्ती, पूर्ववर्ती, योज्य तत्समक (0) और गुणात्मक तत्समक (1) की अवधारणाएँ शामिल हैं।",
  "maths-4":
    "अध्याय 2 (पूर्ण संख्याएँ) में दो संख्याओं के बीच पूर्ण संख्याओं की संख्या, वितरण नियम, शून्य से भाग की स्थिति और प्राकृत व पूर्ण संख्याओं के संबंध को स्पष्ट किया जाता है।",
  "maths-5":
    "अध्याय 2 व 3 में उपयुक्त क्रम से गुणन (8 × 291 × 125), दैनिक व्यय, संख्या रेखा पर बाएँ-दाएँ की स्थिति, तथा 1 (न भाज्य न अभाज्य) और 2 (सबसे छोटी सम अभाज्य संख्या) के नियम आते हैं।",
  "maths-6":
    "अध्याय 3 (संख्याओं के साथ खेलना) में प्रत्येक संख्या का स्वयं का गुणनखंड व गुणज होना, 1–100 के बीच 25 अभाज्य संख्याएँ, 6 की विभाज्यता (2 व 3 दोनों से), HCF (म.स.), सह-अभाज्य संख्याएँ और LCM (ल.स.) के प्रश्न होते हैं।",
  "maths-7":
    "अध्याय 4 (आधारभूत ज्यामितीय अवधारणाएँ) में एक बिंदु से अनगिनत रेखाएँ, दो बिंदुओं से एक अद्वितीय रेखा, किरण (1 अंत बिंदु), रेखाखंड (2 अंत बिंदु), त्रिभुज, वृत्त का व्यास, चतुर्भुज के विकर्ण, समांतर रेखाएँ, त्रिज्यखंड और वृत्तखंड शामिल हैं।",
  "maths-8":
    "अध्याय 5 (प्रारंभिक आकारों को समझना) में समकोण (90°), ऋजुकोण (180°), न्यून कोण (<90°), अधिक कोण (90°–180°), प्रतिवर्ती कोण (180°–360°), घड़ी के कोण, समषट्भुज, घनाभ (6 फलक, 12 किनारे, 8 शीर्ष), घूर्णन, वर्ग और समबाहु त्रिभुज के अंतःकोण (60°) पढ़े जाते हैं।",
  "maths-9":
    "अध्याय 6 (पूर्णांक) में संख्या रेखा पर 0 के बाईं ओर ऋणात्मक पूर्णांक, तुलना (-2 > -5), योज्य प्रतिलोम (+7 का -7, -12 का +12), गहराई (-100 मी) और पूर्णांकों के जोड़-घटाव (-8 + 13 = +5, -15 + (-12) = -27, 25 - (-15) = 40) का अभ्यास होता है।",
  "maths-10":
    "अध्याय 6 व 7 में पूर्णांकों के बीच की संख्याएँ, सबसे बड़ा ऋणात्मक पूर्णांक (-1), तापमान व संख्या रेखा के प्रश्न, तथा भिन्न (अंश व हर), उचित भिन्न और समय की भिन्न (6/24 = 1/4) शामिल हैं।",
  "maths-11":
    "अध्याय 7 (भिन्न) में मिश्रित भिन्न से विषम भिन्न, सरलतम रूप (48/60 = 4/5), समान हर वाली भिन्नों का योग (2/7 + 3/7 = 5/7), तुल्य भिन्न, असमान हर का योग (1/2 + 1/3 = 5/6), भिन्नों की तुलना और दशमलव रूप (7/10 = 0.7, 5 पैसे = ₹0.05) आते हैं।",
  "maths-12":
    "अध्याय 8 व 9 में दशमलव की तुलना (0.1 > 0.09), दशमलव का जोड़-घटाव, मिलान चिह्न (Tally Marks में 5), चित्रालेख (Pictograph), दंड आलेख (Bar Graph) की एकसमान चौड़ाई और पैमाने से ऊँचाई निकालने के प्रश्न हल किए जाते हैं।",
  "maths-13":
    "अध्याय 10 (क्षेत्रमिति) में परिमाप और क्षेत्रफल के सूत्र—आयत का परिमाप 2×(लंबाई+चौड़ाई), वर्ग का परिमाप 4×भुजा, आयत का क्षेत्रफल लंबाई×चौड़ाई, समबाहु त्रिभुज व वर्गाकार/आयताकार मैदान के क्षेत्रफल और बाड़ लगाने के व्यय के प्रश्न आते हैं।",
  "maths-14":
    "अध्याय 11 व 12 में चर (Variable), बीजीय व्यंजक (5n, x+7, 3x+5), सरल समीकरण (x+5=12, 3m=21, 2x-3=9), आयु के व्यंजक, समान इकाई में अनुपात, समानुपात और ऐकिक नियम के प्रश्न शामिल हैं।",
  "maths-15":
    "अध्याय 13 व 14 में सममित रेखाएँ (वर्ग में 4, समबाहु त्रिभुज में 3, वृत्त में अनगिनत), कोण मापने के लिए चाँदा, कोण का समद्विभाजन (90° से 45°) और रेखाखंड के लंब समद्विभाजक की अवधारणाएँ दी जाती हैं।",
  "maths-16":
    "अध्याय 1 से 7 के पुनराभ्यास प्रश्नों में 1 करोड़ के शून्य (7), रोमन अंक C (100), शून्य से गुणा (45×0 = 0), 2 व 5 से विभाज्यता, 15 के गुणनखंड, किरण, संपूर्ण घूर्णन (360°), पूर्णांकों की तुलना और विषम भिन्न (7/4) शामिल हैं।",
  "maths-17":
    "पुनराभ्यास श्रृंखला में सबसे बड़ी व छोटी संख्या का अंतर, क्रमविनिमेय नियम, 24 का अभाज्य गुणनखंडन, 8 व 12 का ल.स. (24), 9 से विभाज्यता, पंचभुज, समद्विबाहु त्रिभुज, घन (Dice), पूर्णांकों का हल, भिन्नों का घटाव, दशमलव व परिमाप/सममिति के प्रश्न आते हैं।",
  "maths-18":
    "उच्च स्तरीय गणित प्रश्नों में खरीदारी के बाद शेष राशि, गुणन की त्रुटि का अंतर, वितरण नियम, म.स. (HCF) व ल.स. (LCM) के व्यावहारिक प्रश्न, क्रमागत विषम संख्याओं का योग, संपूर्ण संख्या और 3 से विभाज्यता के लिए लुप्त अंक निकालना शामिल है।",
  "maths-19":
    "उन्नत अभ्यास में समांतर रेखाखंड (Z या N), कोणों के भागों की तुलना, वर्ग व समचतुर्भुज का अंतर, त्रिभुजाकार प्रिज्म के फलक (5), पूर्णांक व भिन्न के जोड़-घटाव, दशमलव वजन व दूरी, दौड़ की दूरी, टाइलों की संख्या और भुजा दुगुनी करने पर क्षेत्रफल का प्रभाव शामिल हैं।",
  "maths-20":
    "अंतिम अभ्यास प्रश्नों में समषट्भुज की भुजा, आयु व लंबाई के बीजीय व्यंजक, समीकरण का हल, अनुपात व चाल-समय/केलों के प्रश्न, आयत के विकर्ण की सममिति, परकार-पटरी से कोण बनाना (60°), महीने की भिन्न (4/12 = 1/3), दशांश/शतांश स्थानीय मान और कुल पृष्ठों की गणना शामिल है।",
};

export function getPassageForQuestion(
  question: McqItem,
  subjectMeta: SubjectMeta,
  blockIndexInSubject: number,
  groupStartNumber: number,
  groupEndNumber: number
): QuestionPassage {
  const key = `${question.subject}-${blockIndexInSubject}`;
  const rangeLabel = `प्रश्न ${groupStartNumber} से ${groupEndNumber}`;
  const lang: "hi-IN" | "en-US" =
    subjectMeta.slug === "english" ? "en-US" : "hi-IN";

  if (PDF_ALIGNED_PASSAGES[key]) {
    return {
      passageId: key,
      heading: `${subjectMeta.title} • ${question.chapter} (${question.level})`,
      text: PDF_ALIGNED_PASSAGES[key],
      lang,
      rangeLabel,
    };
  }

  // किसी भी विषय के शेष 5-प्रश्न ब्लॉक्स के लिए विषय-संरेखित संदर्भ अनुच्छेद
  const subjectTemplates: Record<SubjectSlug, string> = {
    hindi: `यह संदर्भ अनुच्छेद ${subjectMeta.bookName} के "${question.chapter}" (${question.level} स्तर) से जुड़े अगले 5 प्रश्नों (${rangeLabel}) के लिए है। पाठ के मूल भाव, शब्दार्थ और व्याकरणिक नियम को ध्यान में रखकर सही उत्तर चुनें।`,
    english: `This reference passage aligns with the upcoming 5 questions (${rangeLabel}) from ${subjectMeta.bookName} — "${question.chapter}" (${question.level} level). Read or listen carefully to the passage idea, rule, or meaning before selecting your answer.`,
    maths: `यह संदर्भ अनुच्छेद ${subjectMeta.bookName} के "${question.chapter}" (${question.level} स्तर) से जुड़े अगले 5 प्रश्नों (${rangeLabel}) के लिए है। संबंधित गणितीय नियम, सूत्र या संख्यात्मक चरण को ध्यान से समझकर सही विकल्प चुनें।`,
    science: `यह संदर्भ अनुच्छेद ${subjectMeta.bookName} के "${question.chapter}" (${question.level} स्तर) से जुड़े अगले 5 प्रश्नों (${rangeLabel}) के लिए है। वैज्ञानिक अवधारणा, अवलोकन और कारण-परिणाम को समझकर सही उत्तर चुनें।`,
    "social-science": `यह संदर्भ अनुच्छेद ${subjectMeta.bookName} के "${question.chapter}" (${question.level} स्तर) से जुड़े अगले 5 प्रश्नों (${rangeLabel}) के लिए है। ऐतिहासिक, भौगोलिक या नागरिक तथ्यों के संदर्भ में सही विकल्प चुनें।`,
    sanskrit: `यह संदर्भ अनुच्छेद ${subjectMeta.bookName} के "${question.chapter}" (${question.level} स्तर) से जुड़े अगले 5 प्रश्नों (${rangeLabel}) के लिए है। संस्कृत पद, अर्थ, लिंग-वचन या लकार को समझकर सही उत्तर चुनें।`,
  };

  return {
    passageId: key,
    heading: `${subjectMeta.title} • ${question.chapter} (${question.level})`,
    text: subjectTemplates[question.subject],
    lang,
    rangeLabel,
  };
}

export function getSubjectBlockIndex(
  subject: SubjectSlug,
  tier: number,
  indexInTierPool: number
): number {
  const globalIndexInSubject = (tier - 1) * 50 + indexInTierPool;
  return Math.floor(globalIndexInSubject / 5) + 1;
}