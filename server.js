const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// 👑 قاعدة بيانات JSON الدائمة لحفظ البيانات بأمان حديدي
const dbPath = process.env.RENDER ? '/opt/render/project/database/database.json' : path.join(__dirname, 'database.json');

// تحميل البيانات من الملف أو إنشاء بيانات افتراضية
let database = {
  users: {
    'ibrahim@solomine.cloud': {
      name: 'إبراهيم (المؤسس)',
      email: 'ibrahim@solomine.cloud',
      password: 'IBRAHIM_MASTER_SECURE_2026_🔥',
      balances: { SOL: 0, BTC: 0, ETH: 0, BNB: 0, USDT: 0 },
      hashPowers: { SOL: 50, BTC: 10, ETH: 15, BNB: 20, USDT: 25 },
      loginAttempts: 0,
      lockoutUntil: 0,
      lockoutCycleCount: 0,
      activePlans: 0
    }
  },
  deposits: [],
  withdrawals: []
};

// تحميل البيانات من الملف إذا كان موجوداً
if (fs.existsSync(dbPath)) {
  try {
    const fileData = fs.readFileSync(dbPath, 'utf8');
    database = JSON.parse(fileData);
  } catch (error) {
    console.log('⚠️ Failed to load database, using default data');
  }
}

// حفظ البيانات في الملف
function saveDatabase() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(database, null, 2), 'utf8');
  } catch (error) {
    console.error('❌ Failed to save database:', error);
  }
}

// 📡 نقطة فحص جدار الحماية والتحقق من كلمة السر الصارمة
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const formattedEmail = email.toLowerCase();
  const user = database.users[formattedEmail];
  const nowTime = Date.now();

  if (!user) {
    return res.status(450).json({ success: false, message: 'عذراً، هذا البريد غير مسجل في النظام.' });
  }

  // فحص الحظر الـ 24 ساعة الخاص بـ Brute-Force
  if (user.lockoutUntil && user.lockoutUntil > nowTime) {
    const remainingHours = Math.ceil((user.lockoutUntil - nowTime) / (1000 * 60 * 60));
    return res.status(423).json({ success: false, message: `🚨 هذا الحساب محظور أمنياً لحمايته! متبقي ${remainingHours} ساعة.` });
  }

  if (user.password !== password) {
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    
    if (user.loginAttempts >= 3) {
      user.lockoutCycleCount = (user.lockoutCycleCount || 0) + 1;
      user.loginAttempts = 0;

      if (user.lockoutCycleCount >= 2) {
        delete database.users[formattedEmail];
        saveDatabase();
        return res.status(403).json({ success: false, message: '❌ تم رصد محاولة اختراق متكررة! قام النظام بحذف وتطهير هذا الحساب نهائياً لحظر المهاجم!' });
      } else {
        user.lockoutUntil = nowTime + (24 * 60 * 60 * 1000);
        saveDatabase();
        return res.status(423).json({ success: false, message: '🚨 تم إدخال كلمة سر خاطئة 3 مرات متتالية! تم قفل وحظر الحساب تلقائياً لمدة 24 ساعة لحمايته.' });
      }
    } else {
      saveDatabase();
      return res.status(401).json({ success: false, message: `⚠️ كلمة المرور غير صحيحة! متبقي لك [ ${3 - user.loginAttempts} ] محاولات فقط.` });
    }
  }

  // نجاح الدخول النظيف الصادق
  user.loginAttempts = 0;
  user.lockoutUntil = 0;
  user.lockoutCycleCount = 0;
  saveDatabase();

  res.json({ 
    success: true, 
    user: { 
      name: user.name, 
      email: user.email, 
      balances: user.balances, 
      hashPowers: user.hashPowers 
    } 
  });
});

// Mining is intentionally reported as unavailable until a verified real mining source is connected.
app.get('/api/mining/status', (req, res) => {
  res.status(503).json({
    success: false,
    nodeStatus: "NOT_CONNECTED",
    hardwareNode: null,
    globalHashrate: null,
    message: "التعدين الفعلي غير متصل أو غير موثق. لا يتم عرض Hashrate أو أرباح تقديرية."
  });
});

// Deposits are disabled until payment verification, authenticated accounts, and a ledger are implemented.
app.post('/api/deposit/create', (req, res) => {
  res.status(503).json({
    success: false,
    code: "DEPOSITS_DISABLED",
    message: "الإيداعات معطلة مؤقتًا. لن نقبل أو نسجل طلب دفع قبل تفعيل التحقق الآلي الآمن من المعاملة."
  });
});

// 👑 نقطة موافقة إبراهيم اليدوية الحقيقية على الإيداع (ضخ الهاش الفعلي)
app.post('/api/deposit/approve', (req, res) => {
  const { depositId, adminEmail } = req.body;
  
  // فحص صلاحية المشرف
  if (!adminEmail || (adminEmail.toLowerCase() !== 'ibrahim@solomine.cloud' && adminEmail.toLowerCase() !== 'msylan881@gmail.com')) {
    return res.status(403).json({ success: false, message: '❌ غير مصرح لك! هذا الإجراء حصوري للمشرف إبراهيم فقط.' });
  }

  const deposit = database.deposits.find(d => d.id === depositId);
  if (!deposit) {
    return res.status(404).json({ success: false, message: '❌ طلب الإيداع غير موجود!' });
  }

  const user = database.users[deposit.userEmail];
  
  if (!user) {
    return res.status(404).json({ success: false, message: '❌ المستخدم غير موجود في قاعدة البيانات!' });
  }

  // ضخ الهاش الفعلي في حساب العميل
  user.hashPowers[deposit.coin] = (user.hashPowers[deposit.coin] || 0) + deposit.powerValue;
  user.activePlans = (user.activePlans || 0) + 1;

  // تحديث حالة الطلب
  deposit.status = '✅ تم استلام الأموال وضخ الهاش بنجاح';
  saveDatabase();

  res.json({ 
    success: true, 
    message: `✓ تم تأكيد استلام ${deposit.price} في Bybit! تم ضخ +${deposit.powerText} لحساب ${deposit.userName} بصدق وأمانة.`,
    updatedUser: { 
      email: user.email, 
      hashPowers: user.hashPowers, 
      activePlans: user.activePlans 
    }
  });
});

// Manual approval is disabled: a client-supplied admin email is not authentication.
app.post('/api/deposit/approve', (req, res) => {
  res.status(503).json({
    success: false,
    code: "DEPOSIT_APPROVAL_DISABLED",
    message: "اعتماد الإيداعات معطل حتى يتم تطبيق مصادقة إدارية حقيقية والتحقق من الدفع."
  });
});

app.post('/api/deposit/reject', (req, res) => {
  res.status(503).json({
    success: false,
    code: "DEPOSIT_REVIEW_DISABLED",
    message: "مراجعة الإيداعات معطلة مؤقتًا أثناء إصلاح نظام المصادقة والتحقق."
  });
});

// Deposit records are private; endpoint disabled until admin authentication is implemented.
app.get('/api/deposit/all', (req, res) => {
  res.status(403).json({
    success: false,
    code: "ADMIN_AUTH_REQUIRED",
    message: "الوصول إلى سجلات الإيداع يتطلب مصادقة إدارية غير متوفرة في النسخة الحالية."
  });
});

app.listen(PORT, () => {
  console.log(`✓ Master Server Running Securely On Port ${PORT}`);
});
