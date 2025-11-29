import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, TextInput, ScrollView, 
  Alert, ActivityIndicator, SafeAreaView, Modal, Linking, Image, TouchableOpacity,
  Share, StatusBar, Animated, Easing, Dimensions, FlatList, KeyboardAvoidingView, Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons'; 
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
// ВАЖНО: Добавлены query, orderBy, limit в импорт ниже
import { getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp, increment, arrayUnion, arrayRemove, query, orderBy, limit } from 'firebase/firestore';

// Размеры экрана
const { width, height } = Dimensions.get('window');

// --- 1. НАСТРОЙКИ ---
const firebaseConfig = {
  apiKey: "AIzaSyBc7bTnllWeIxZWOpZ3W1AHt8KCuynXiVM",
  authDomain: "wishlist---app.firebaseapp.com",
  projectId: "wishlist---app",
  storageBucket: "wishlist---app.firebasestorage.app",
  messagingSenderId: "200362501782",
  appId: "1:200362501782:web:d6a73c4b4bad221dae44b7"
};

const ADMITAD_CONFIG = {
  clientId: 'iWjYWfzXgxHTb0n3SR2xKEmDPrghrr',
  base64Header: 'aVdqWVdmelhneEhUYjBuM1NSMnhLRW1EUHJnaHJyOlVlN2hTaHE2UUppRWEzYjZsU2JSdXJJcXN0bzN2UA==',
  websiteId: '2461003',
  scope: 'deeplink_generator advcampaigns_for_website public_data'
};

let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {}

const appId = 'wishlist-mobile-live';
const AVAILABLE_CURRENCIES = ['₽', '$', '₪', '€'];

// --- ХЕЛПЕРЫ ЦЕН ---
const formatDisplayPrice = (num) => {
  if (num === null || num === undefined) return "";
  if (num % 1 === 0) return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return num.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

const parsePrice = (text) => {
  if (!text) return 0;
  const cleaned = text.toString().replace(/,/g, '.').replace(/\s/g, '');
  const floatVal = parseFloat(cleaned);
  return isNaN(floatVal) ? 0 : floatVal;
};

// --- 2. ПЕРЕВОДЫ ---
const translations = {
  ru: {
    title: "WishList", add: "Добавить желание", paste: "Ссылка на товар...",
    manualPrice: "Стоимость", reserve: "Забронировать", reserved: "ЗАНЯТО",
    cancel: "Снять бронь", chipIn: "Скинуться", guest: "Гость", owner: "Владелец",
    parsing: "Ищу...", collected: "Собрано", enterAmount: "Сумма участия",
    send: "Внести", delete: "Удалить", edit: "Изм.", 
    save: "Сохранить", editItem: "Редактирование", link: "Магазин", 
    youReserved: "Вы забронировали", deleteConfirm: "Удалить?",
    share: "Поделиться", reserveTitle: "Как забронировать?", 
    reservePublic: "Публично", 
    reserveSecret: "Анонимно 🕵️",
    secretGuest: "Аноним", 
    fullyFundedText: "Ура! Деньги собраны💰 Вася казначей, иди за подарком😁",
    logoSubtitle: "Твои мечты",
    chatTitle: "Чат гостей 💬", chatPlaceholder: "Сообщение...", chatSend: "Отпр.",
    enterNameTitle: "Как вас зовут?", enterNameSub: "Чтобы друзья знали, кто пишет", namePlaceholder: "Имя", joinChat: "Войти"
  },
  en: {
    title: "WishList", add: "Add Wish", paste: "Link...",
    manualPrice: "Cost", reserve: "Reserve", reserved: "RESERVED",
    cancel: "Unreserve", chipIn: "Chip In", guest: "Guest", owner: "Owner",
    parsing: "Parsing...", collected: "Raised", enterAmount: "Amount",
    send: "Send", delete: "Del", edit: "Edit", 
    save: "Save", editItem: "Edit Item", link: "Shop", 
    youReserved: "You reserved", deleteConfirm: "Delete?",
    share: "Share", reserveTitle: "Reservation Type", reservePublic: "Public", 
    reserveSecret: "Anonymous 🕵️",
    secretGuest: "Anonymous", 
    fullyFundedText: "Done! Money collected 🥳",
    logoSubtitle: "Your dreams",
    chatTitle: "Guest Chat 💬", chatPlaceholder: "Message...", chatSend: "Send",
    enterNameTitle: "What's your name?", enterNameSub: "So friends know who is chatting", namePlaceholder: "Name", joinChat: "Join"
  },
  he: {
    title: "WishList", add: "הוסף משאלה", paste: "קישור...",
    manualPrice: "עלות", reserve: "שמור", reserved: "שמור",
    cancel: "בטל שמירה", chipIn: "להשתתף", guest: "אורח", owner: "בעלים",
    parsing: "מחפש...", collected: "נאסף", enterAmount: "סכום",
    send: "שלח", delete: "מחק", edit: "ערוך", 
    save: "שמור", editItem: "עורך", link: "חנות", 
    youReserved: "אתה", deleteConfirm: "למחוק?",
    share: "שתף", reserveTitle: "סוג הזמנה", reservePublic: "פומבי", 
    reserveSecret: "אנונימי 🕵️",
    secretGuest: "אנונימי", 
    fullyFundedText: "הכסף נאסף! 🥳",
    logoSubtitle: "החלומות שלך",
    chatTitle: "צ'אט אורחים 💬", chatPlaceholder: "הודעה...", chatSend: "שלח",
    enterNameTitle: "מה השם שלך?", enterNameSub: "", namePlaceholder: "שם", joinChat: "הצטרף"
  }
};

// --- СТИЛИ ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F8' },
  header: { 
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#FFF',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 5, zIndex: 10
  },
  logoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  logoText: { fontSize: 26, fontWeight: '900', color: '#2D3436', letterSpacing: -0.5 },
  logoSub: { fontSize: 12, color: '#A0A0A0', fontWeight: '600', marginTop: -5 },
  
  switchContainer: {
    width: 140, height: 36, backgroundColor: '#E0E6ED', borderRadius: 18,
    flexDirection: 'row', position: 'relative', padding: 3
  },
  switchKnob: {
    position: 'absolute', width: '50%', height: 30, top: 3, borderRadius: 15,
    backgroundColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 2,
    zIndex: 1
  },
  switchTextContainer: { flex: 1, flexDirection: 'row', zIndex: 2 },
  switchBtn: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  switchText: { fontSize: 12, fontWeight: '700', color: '#636E72' },
  switchTextActive: { color: '#2D3436' },

  card: {
    backgroundColor: '#FFF', borderRadius: 20, marginHorizontal: 15, marginBottom: 20, padding: 15,
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 6,
    position: 'relative'
  },
  cardInner: { flexDirection: 'row' },
  img: { width: 80, height: 80, borderRadius: 12, marginRight: 15, backgroundColor: '#f0f0f0' },
  
  btn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', minWidth: 80 },
  btnPrimary: { backgroundColor: '#6C5CE7' },
  btnSuccess: { backgroundColor: '#00B894' },
  btnDanger: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#FF7675' },
  btnGhost: { backgroundColor: '#F1F2F6' },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  btnTextDanger: { color: '#FF7675', fontWeight: '700', fontSize: 13 },
  btnTextGhost: { color: '#636E72', fontWeight: '700', fontSize: 13 },
  
  input: { backgroundColor: '#F1F2F6', borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 10, color: '#2D3436' },
  progressBarBg: { height: 10, backgroundColor: '#DFE6E9', borderRadius: 5, width: '100%', marginTop: 10, overflow: 'hidden' },
  progressBarFill: { height: 10, borderRadius: 5 },
  
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#FFF', borderRadius: 24, padding: 30, shadowColor: '#000', shadowOpacity: 0.25, elevation: 20 },
  
  confettiContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999, pointerEvents: 'none' },
  confettiPiece: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  successMessageContainer: { backgroundColor: '#E3F9E5', padding: 10, borderRadius: 10, alignItems:'center', marginBottom:10 },
  successMessageText: { color: '#00B894', fontWeight: '800', fontSize: 14, textAlign:'center' },

  // СТИЛИ ЧАТА
  chatContainer: { flex: 1, backgroundColor: '#F2F4F8' },
  chatHeader: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#EEE', alignItems: 'center', backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  chatTitle: { fontSize: 18, fontWeight: '800', color: '#2D3436' },
  messageBubble: { padding: 10, borderRadius: 15, marginBottom: 10, maxWidth: '80%' },
  myMessage: { backgroundColor: '#6C5CE7', alignSelf: 'flex-end', borderBottomRightRadius: 2 },
  otherMessage: { backgroundColor: '#FFF', alignSelf: 'flex-start', borderBottomLeftRadius: 2 },
  msgText: { color: '#2D3436', fontSize: 15 },
  myMsgText: { color: '#FFF', fontSize: 15 },
  senderName: { fontSize: 10, color: '#B2BEC3', marginBottom: 2 },
  chatInputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE' },

  // SPLASH SCREEN
  splashContainer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#6C5CE7',
    justifyContent: 'center', alignItems: 'center',
    zIndex: 10000, elevation: 10000
  },
  splashIconContainer: {
    width: 120, height: 120,
    backgroundColor: 'white',
    borderRadius: 30,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
    marginBottom: 20
  },
  splashText: { color: 'white', fontSize: 32, fontWeight: '900', letterSpacing: 1 }
});

// --- КОМПОНЕНТ КОНФЕТТИ ---
const ConfettiExplosion = () => {
  const [pieces] = useState(() =>
    [...Array(60)].map(() => ({
      animY: new Animated.Value(0), animX: new Animated.Value(0),
      rotateZ: new Animated.Value(0), rotateX: new Animated.Value(0), opacity: new Animated.Value(1),
      startX: Math.random() * width, startY: height, 
      color: ['#FFD700', '#FF6347', '#1E90FF', '#32CD32', '#FF69B4'][Math.floor(Math.random() * 5)],
      drift: (Math.random() - 0.5) * 300 
    }))
  );
  useEffect(() => {
    Animated.stagger(10, pieces.map(piece => {
      return Animated.parallel([
        Animated.timing(piece.animY, { toValue: -height - 100, duration: 2500 + Math.random() * 1000, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(piece.animX, { toValue: piece.drift, duration: 3000, useNativeDriver: true }),
        Animated.timing(piece.rotateZ, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(piece.rotateX, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(piece.opacity, { toValue: 0, duration: 3000, useNativeDriver: true })
      ]);
    })).start();
  }, []);
  return (
    <View style={styles.confettiContainer} pointerEvents="none">
      {pieces.map((p, i) => (
        <Animated.View key={i} style={[styles.confettiPiece, { backgroundColor: p.color, left: p.startX, top: p.startY, opacity: p.opacity, transform: [{ translateY: p.animY }, { translateX: p.animX }, { rotateZ: p.rotateZ.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }, { rotateX: p.rotateX.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }]}]} />
      ))}
    </View>
  );
};

// --- SPLASH SCREEN ---
const SplashScreen = () => {
    const scaleAnim = useRef(new Animated.Value(0.5)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.parallel([
            Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }),
            Animated.timing(opacityAnim, { toValue: 1, duration: 800, useNativeDriver: true })
        ]).start();
    }, []);
    return (
        <View style={styles.splashContainer}>
            <StatusBar barStyle="light-content" />
            <Animated.View style={[styles.splashIconContainer, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
                <Text style={{fontSize: 60}}>🎁</Text>
            </Animated.View>
            <Animated.Text style={[styles.splashText, { opacity: opacityAnim }]}>WishList</Animated.Text>
        </View>
    );
};
// --- 3. ПРИЛОЖЕНИЕ ---
export default function App() {
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  
  // ИЗМЕНЕНИЕ: showSplash по умолчанию true
  const [showSplash, setShowSplash] = useState(true);
  
  const [loading, setLoading] = useState(true);
  const [isParsing, setIsParsing] = useState(false);
  const [isOwner, setIsOwner] = useState(true);
  const [admitadToken, setAdmitadToken] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const [chatVisible, setChatVisible] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [userName, setUserName] = useState('');
  const [nameModalVisible, setNameModalVisible] = useState(false);

  const switchAnim = useRef(new Animated.Value(1)).current; 
  const [lang, setLang] = useState('ru'); 
  const t = translations[lang];

  const [newItemText, setNewItemText] = useState('');
  const [manualPrice, setManualPrice] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('₽');

  const [chipModalVisible, setChipModalVisible] = useState(false);
  const [chipItemId, setChipItemId] = useState(null);
  const [chipAmount, setChipAmount] = useState('');

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCurrency, setEditCurrency] = useState('');

  // ТАЙМЕР ЗАСТАВКИ
  useEffect(() => {
      // Заставка висит минимум 2.5 секунды для красоты
      const timer = setTimeout(() => {
          setShowSplash(false);
      }, 2500);
      return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: isOwner ? 1 : 0, duration: 200, useNativeDriver: false
    }).start();
  }, [isOwner]);

  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    signInAnonymously(auth).catch(e => {});
    const unsub = onAuthStateChanged(auth, u => setUser(u));
    const getToken = async () => { try { /* Admitad logic */ } catch(e){} };
    getToken();
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'wishlist_items');
    const unsub = onSnapshot(colRef, snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
      setItems(data);
      if (!isOwner) {
         const hasJustFunded = data.some(i => i.isCrowdfunding && i.raised >= i.price && i.price > 0 && !i.reservedBy);
         if (hasJustFunded && !showCelebration) {
             setShowCelebration(true);
             setTimeout(() => setShowCelebration(false), 5000); 
         }
      }
      setLoading(false);
    });
    return () => unsub();
  }, [user, isOwner]); 

  useEffect(() => {
      if (!db) return;
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'chat_messages'), orderBy('createdAt', 'desc'), limit(50));
      const unsub = onSnapshot(q, (snap) => {
          setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
  }, []);

  const handleOpenChat = () => { setChatVisible(true); };
  const handleSendMessage = async () => {
      if (!chatText.trim()) return;
      if (!isOwner && !userName.trim()) { setNameModalVisible(true); return; }
      const senderName = isOwner ? t.owner : userName;
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'chat_messages'), {
          text: chatText, senderId: user.uid, senderName: senderName, createdAt: serverTimestamp(), isOwnerMsg: isOwner
      });
      setChatText('');
  };
  const handleSaveName = () => { if (userName.trim()) { setNameModalVisible(false); handleSendMessage(); } };
  const getDomainName = (url) => { try { return new URL(url).hostname.replace('www.', ''); } catch (e) { return "link"; } };

  const handleAddItem = async () => {
    if (!newItemText.trim()) return;
    setIsParsing(true);
    let url = null; let affUrl = null;
    const foundUrl = newItemText.match(/(https?:\/\/[^\s]+)/g);
    let title = newItemText; 
    let image = "https://cdn-icons-png.flaticon.com/512/2550/2550244.png"; 

    if (foundUrl) {
        url = foundUrl[0]; affUrl = url;
        const domain = getDomainName(url);
        if (title.trim() === url) title = `Ссылка на ${domain}`;
        let success = false;
        try {
            const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`);
            const json = await res.json();
            if(json.status === 'success' && json.data) {
                if(json.data.title) title = json.data.title;
                if(json.data.image?.url) image = json.data.image.url;
                success = true;
            }
        } catch(e){}
        if (!success) {
            try {
               const res = await fetch(`https://jsonlink.io/api/extract?url=${encodeURIComponent(url)}`);
               const json = await res.json();
               if (json.title) {
                   title = json.title;
                   if (json.images && json.images.length > 0) image = json.images[0];
                   success = true;
               }
            } catch (e) {}
        }
        if (!success) {
             if (title.includes('http')) title = `Товар с ${domain.toUpperCase()}`;
        }
    }
    const price = parsePrice(manualPrice);
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'wishlist_items'), {
        title: title.trim(), originalUrl: url, affiliateUrl: affUrl, price, currency: selectedCurrency,
        image, createdAt: serverTimestamp(), reservedBy: null, isSecret: false, 
        raised: 0, likes: [], isCrowdfunding: price > 0, ownerId: user?.uid
    });
    setNewItemText(''); setManualPrice(''); setIsParsing(false);
  };
  
  const handleShare = async () => {
    try {
        const message = items.map((item, index) => {
            const link = item.affiliateUrl || item.originalUrl || '';
            return `${index + 1}. ${item.title} \n💰 ${formatDisplayPrice(item.price)} ${item.currency} \n🔗 ${link}`;
        }).join('\n\n');
        await Share.share({ message: `🎁 Wishlist:\n\n${message}` });
    } catch (error) {}
  };

  const handleLike = async (item) => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'wishlist_items', item.id);
      const isLiked = item.likes?.includes(user.uid);
      if(isLiked) await updateDoc(ref, { likes: arrayRemove(user.uid) });
      else await updateDoc(ref, { likes: arrayUnion(user.uid) });
  };
  const handleDelete = (id) => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'wishlist_items', id));

  const handleReserve = async (item) => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'wishlist_items', item.id);
      if(item.reservedBy === user.uid) {
          await updateDoc(ref, { reservedBy: null, isSecret: false });
          return;
      }
      Alert.alert(t.reserveTitle, "", [
          { text: t.cancel, style: "cancel" },
          { text: t.reservePublic, onPress: async () => await updateDoc(ref, { reservedBy: user.uid, isSecret: false }) },
          { text: t.reserveSecret, onPress: async () => await updateDoc(ref, { reservedBy: user.uid, isSecret: true }) }
      ]);
  };

  const openEdit = (item) => { setEditingItem(item); setEditTitle(item.title); setEditPrice(item.price.toString()); setEditCurrency(item.currency); setEditModalVisible(true); };
  const saveEditFn = async () => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'wishlist_items', editingItem.id);
      const newPrice = parsePrice(editPrice);
      await updateDoc(ref, { title: editTitle, price: newPrice, currency: editCurrency, isCrowdfunding: newPrice > 0 });
      setEditModalVisible(false);
  };
  const saveChipFn = async () => {
      const amount = parsePrice(chipAmount);
      if (amount > 0) {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'wishlist_items', chipItemId);
          await updateDoc(ref, { raised: increment(amount) });
      }
      setChipModalVisible(false);
  };
  // Если таймер заставки не кончился ИЛИ данные еще грузятся - показываем Splash
  // (Но ActivityIndicator убрали, так как Splash его заменяет)
  if (showSplash || loading) {
      return <SplashScreen />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {showCelebration && <ConfettiExplosion />}

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
            <View>
                <Text style={styles.logoText}>🎁 {t.title}</Text>
                <Text style={styles.logoSub}>{t.logoSubtitle}</Text>
            </View>
            <TouchableOpacity onPress={() => setLang(l => l === 'ru' ? 'en' : l === 'en' ? 'he' : 'ru')}>
                <Text style={{fontWeight:'800', color: '#B2BEC3', fontSize: 16}}>{lang.toUpperCase()}</Text>
            </TouchableOpacity>
        </View>

        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            <TouchableOpacity onPress={() => setIsOwner(!isOwner)} activeOpacity={1} style={styles.switchContainer}>
                <Animated.View style={[styles.switchKnob, { left: switchAnim.interpolate({ inputRange: [0, 1], outputRange: [2, 68] }) }]} />
                <View style={styles.switchTextContainer}>
                    <View style={styles.switchBtn}>
                        <Text style={[styles.switchText, !isOwner && styles.switchTextActive]}>{t.guest}</Text>
                    </View>
                    <View style={styles.switchBtn}>
                        <Text style={[styles.switchText, isOwner && styles.switchTextActive]}>{t.owner}</Text>
                    </View>
                </View>
            </TouchableOpacity>
            
            <View style={{flexDirection: 'row', gap: 10}}>
                <TouchableOpacity onPress={handleOpenChat} style={{backgroundColor: '#E1F0FF', padding: 8, borderRadius: 50}}>
                    <Feather name="message-circle" size={20} color="#0984E3" />
                </TouchableOpacity>

                <TouchableOpacity onPress={handleShare} style={{backgroundColor: '#DFE6E9', padding: 8, borderRadius: 50}}>
                    <Feather name="share-2" size={20} color="#2D3436" />
                </TouchableOpacity>
            </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{paddingTop: 20, paddingBottom: 50}}>
        
        {/* ADD FORM (OWNER ONLY) */}
        {isOwner && (
            <View style={styles.card}>
                <Text style={{fontWeight:'800', fontSize: 16, marginBottom:15, color:'#2D3436'}}>{t.add}</Text>
                <TextInput style={styles.input} placeholder={t.paste} value={newItemText} onChangeText={setNewItemText} placeholderTextColor="#B2BEC3"/>
                <View style={{flexDirection: 'row', gap: 10}}>
                    <TextInput 
                        style={[styles.input, {flex:1}]} placeholder={t.manualPrice} value={manualPrice} 
                        keyboardType="decimal-pad" onChangeText={setManualPrice}
                        placeholderTextColor="#B2BEC3"
                    />
                    {AVAILABLE_CURRENCIES.map(c => (
                        <TouchableOpacity key={c} onPress={() => setSelectedCurrency(c)} 
                            style={[styles.btn, selectedCurrency===c ? styles.btnPrimary : styles.btnGhost, {height: 50, minWidth: 50, paddingHorizontal:0}]}>
                            <Text style={selectedCurrency===c ? styles.btnText : styles.btnTextGhost}>{c}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <TouchableOpacity style={[styles.btn, styles.btnSuccess, {marginTop: 5}]} onPress={handleAddItem} disabled={isParsing}>
                    <Text style={styles.btnText}>{isParsing ? t.parsing : t.add}</Text>
                </TouchableOpacity>
            </View>
        )}
                {/* LIST */}
        {items.map(item => {
            const isReserved = !!item.reservedBy;
            const isReservedByMe = item.reservedBy === user?.uid;
            
            const progress = item.price > 0 ? Math.min((item.raised / item.price) * 100, 100) : 0;
            const isFullyFunded = item.raised >= item.price && item.price > 0;

            let reservedLabel = t.reserved;
            if (isOwner && item.isSecret) reservedLabel = t.secretGuest;

            return (
                <View key={item.id} style={styles.card}>
                    <View style={styles.cardInner}>
                        <Image source={{uri: item.image}} style={styles.img} resizeMode="contain" />
                        <View style={{flex: 1, justifyContent:'space-between'}}>
                            <View>
                                <Text style={{fontWeight: '800', fontSize: 16, color: '#2D3436', marginBottom: 4, lineHeight: 20}} numberOfLines={3}>
                                    {item.title}
                                </Text>
                                <Text style={{color: '#636E72', fontSize: 15, fontWeight: '600'}}>
                                    {formatDisplayPrice(item.price)} {item.currency} 
                                    {item.originalUrl && (
                                        <Text style={{color: '#6C5CE7'}} onPress={() => Linking.openURL(item.affiliateUrl || item.originalUrl)}> • {t.link} <Feather name="external-link" size={12} /></Text>
                                    )}
                                </Text>
                            </View>

                            {isReserved && (
                                <View style={{backgroundColor: '#FFEAA7', alignSelf:'flex-start', paddingHorizontal:8, paddingVertical:4, borderRadius:6, marginTop:8}}>
                                    <Text style={{color: '#D35400', fontWeight: '800', fontSize:11}}>{reservedLabel}</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* ШКАЛА И СООБЩЕНИЕ (ДЛЯ ГОСТЯ) */}
                    {item.isCrowdfunding && !isOwner && (
                        <View style={{marginTop: 15}}>
                            {isFullyFunded && !isReserved ? (
                                <View style={styles.successMessageContainer}>
                                    {/* ИСПРАВЛЕНО: Теперь используется t.fullyFundedText для перевода */}
                                    <Text style={styles.successMessageText}>{t.fullyFundedText}</Text>
                                </View>
                            ) : (
                                !isReserved && (
                                    <>
                                        <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom: 2}}>
                                            <Text style={{fontSize: 12, color:'#B2BEC3', fontWeight:'600'}}>{t.collected}: {formatDisplayPrice(item.raised)}</Text>
                                            <Text style={{fontSize: 12, color:'#B2BEC3', fontWeight:'600'}}>{Math.round(progress)}%</Text>
                                        </View>
                                        <View style={styles.progressBarBg}>
                                            <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: '#00B894' }]} />
                                        </View>
                                    </>
                                )
                            )}
                        </View>
                    )}

                    {/* ШКАЛА (ДЛЯ ВЛАДЕЛЬЦА) - БЕЗ ТЕКСТА */}
                    {item.isCrowdfunding && isOwner && !isReserved && (
                        <View style={{marginTop: 15}}>
                             <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom: 2}}>
                                <Text style={{fontSize: 12, color:'#B2BEC3', fontWeight:'600'}}>{t.collected}: {formatDisplayPrice(item.raised)}</Text>
                                <Text style={{fontSize: 12, color:'#B2BEC3', fontWeight:'600'}}>{Math.round(progress)}%</Text>
                             </View>
                             <View style={styles.progressBarBg}>
                                <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: isFullyFunded ? '#00B894' : '#74B9FF' }]} />
                            </View>
                        </View>
                    )}

                    {/* BUTTONS */}
                    <View style={{flexDirection: 'row', justifyContent: 'flex-end', marginTop: 15, gap: 10}}>
                        {isOwner ? (
                            <>
                                <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => openEdit(item)}>
                                    <Feather name="edit-2" size={18} color="#2D3436" />
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => handleDelete(item.id)}>
                                    <Feather name="trash-2" size={18} color="#FF7675" />
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                {/* Кнопка "Скинуться" */}
                                {!isReserved && item.isCrowdfunding && (
                                    <TouchableOpacity style={[styles.btn, styles.btnSuccess, {flexDirection:'row'}]} onPress={() => {setChipItemId(item.id); setChipAmount(''); setChipModalVisible(true);}}>
                                        <Feather name="dollar-sign" size={14} color="white" style={{marginRight:4}} />
                                        <Text style={styles.btnText}>{t.chipIn}</Text>
                                    </TouchableOpacity>
                                )}
                                
                                <TouchableOpacity 
                                    style={[styles.btn, isReservedByMe ? styles.btnDanger : styles.btnPrimary]} 
                                    onPress={() => handleReserve(item)}
                                >
                                    <Text style={isReservedByMe ? styles.btnTextDanger : styles.btnText}>
                                        {isReservedByMe ? t.cancel : t.reserve}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity onPress={() => handleLike(item)} style={{justifyContent:'center', paddingHorizontal: 5}}>
                                    <Feather name="heart" size={24} color={item.likes?.includes(user.uid) ? "#FF7675" : "#DFE6E9"} />
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            );
        })}
      </ScrollView>

      {/* MODAL EDIT */}
      <Modal visible={editModalVisible} transparent={true} animationType="fade">
          <View style={styles.modalContainer}>
              <View style={styles.modalContent}>
                  <Text style={{fontSize: 22, fontWeight:'800', marginBottom: 20, textAlign:'center', color:'#2D3436'}}>{t.editItem}</Text>
                  <TextInput style={styles.input} value={editTitle} onChangeText={setEditTitle} />
                  <View style={{flexDirection: 'row', gap:10, marginBottom: 20}}>
                      <TextInput style={[styles.input, {flex:1}]} value={editPrice} keyboardType="decimal-pad" onChangeText={setEditPrice} />
                      <View style={[styles.input, {justifyContent:'center'}]}><Text style={{fontWeight:'bold'}}>{editCurrency}</Text></View>
                  </View>
                  <View style={{flexDirection: 'row', gap: 10}}>
                      <TouchableOpacity style={[styles.btn, styles.btnGhost, {flex:1}]} onPress={() => setEditModalVisible(false)}>
                          <Text style={styles.btnTextGhost}>{t.cancel}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.btn, styles.btnSuccess, {flex:1}]} onPress={saveEditFn}>
                          <Text style={styles.btnText}>{t.save}</Text>
                      </TouchableOpacity>
                  </View>
              </View>
          </View>
      </Modal>

      {/* MODAL CHIP IN */}
      <Modal visible={chipModalVisible} transparent={true} animationType="fade">
          <View style={styles.modalContainer}>
              <View style={styles.modalContent}>
                  <Text style={{fontSize: 18, marginBottom: 15, textAlign:'center', fontWeight:'600', color:'#636E72'}}>{t.enterAmount}</Text>
                  <TextInput 
                    style={[styles.input, {fontSize: 32, textAlign: 'center', fontWeight:'800', color: '#00B894', padding: 20}]} 
                    value={chipAmount} keyboardType="decimal-pad" autoFocus
                    onChangeText={setChipAmount} 
                  />
                  <View style={{flexDirection: 'row', gap: 10, marginTop: 10}}>
                      <TouchableOpacity style={[styles.btn, styles.btnGhost, {flex:1}]} onPress={() => setChipModalVisible(false)}>
                          <Text style={styles.btnTextGhost}>{t.cancel}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.btn, styles.btnSuccess, {flex:1}]} onPress={saveChipFn}>
                          <Text style={styles.btnText}>{t.send}</Text>
                      </TouchableOpacity>
                  </View>
              </View>
          </View>
      </Modal>

      {/* MODAL CHAT */}
      <Modal visible={chatVisible} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.chatContainer}>
              <View style={styles.chatHeader}>
                  <Text style={styles.chatTitle}>{t.chatTitle}</Text>
                  <TouchableOpacity style={{position:'absolute', right: 20, top: 20}} onPress={() => setChatVisible(false)}>
                      <Feather name="x" size={24} color="#2D3436"/>
                  </TouchableOpacity>
              </View>
              
              <FlatList
                  data={messages}
                  inverted
                  keyExtractor={item => item.id}
                  contentContainerStyle={{padding: 15}}
                  renderItem={({item}) => (
                      <View style={[styles.messageBubble, item.senderId === user?.uid ? styles.myMessage : styles.otherMessage]}>
                          <Text style={styles.senderName}>{item.senderName}</Text>
                          <Text style={item.senderId === user?.uid ? styles.myMsgText : styles.msgText}>{item.text}</Text>
                      </View>
                  )}
              />

              <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
                  <View style={styles.chatInputContainer}>
                      <TextInput 
                          style={[styles.input, {flex:1, marginBottom:0}]} 
                          placeholder={t.chatPlaceholder}
                          value={chatText}
                          onChangeText={setChatText}
                      />
                      <TouchableOpacity style={[styles.btn, styles.btnPrimary, {marginLeft: 10, minWidth: 60}]} onPress={handleSendMessage}>
                          <Text style={styles.btnText}>{t.chatSend}</Text>
                      </TouchableOpacity>
                  </View>
              </KeyboardAvoidingView>
          </SafeAreaView>
      </Modal>

      {/* MODAL ENTER NAME (For Chat) */}
      <Modal visible={nameModalVisible} transparent={true} animationType="fade">
          <View style={styles.modalContainer}>
              <View style={styles.modalContent}>
                  <Text style={{fontSize: 20, fontWeight:'800', marginBottom: 5, textAlign:'center'}}>{t.enterNameTitle}</Text>
                  <Text style={{fontSize: 14, color:'#888', marginBottom: 15, textAlign:'center'}}>{t.enterNameSub}</Text>
                  <TextInput style={styles.input} placeholder={t.namePlaceholder} value={userName} onChangeText={setUserName} autoFocus />
                  <TouchableOpacity style={[styles.btn, styles.btnPrimary, {marginTop: 10}]} onPress={handleSaveName}>
                      <Text style={styles.btnText}>{t.joinChat}</Text>
                  </TouchableOpacity>
              </View>
          </View>
      </Modal>

    </View>
  );
}

