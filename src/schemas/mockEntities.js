/**
 * Single-Persona Rule: one prototype object per role only.
 * Do not add long lists of mock people here.
 */

export const mockPatient = {
  id: 'pt-69001',
  role: 'patient',
  hn: 'HN-69001',
  title: { th: 'คุณ', en: 'Mr.' },
  firstName: { th: 'สมชาย', en: 'Somchai' },
  lastName: { th: 'ใจดี', en: 'Jaidee' },
  age: 42,
  birthDate: '1984-03-15',
  gender: 'male',
  phone: '0812345678',
  email: 'somchai.j@example.com',
  nationalId: '1-1009-00xxx-xx-1', // masked for display
  bloodType: 'O',
  drugAllergies: ['Penicillin'],
  foodAllergies: [],
  chronicDiseases: ['ความดันโลหิตสูง'],
  chronicDiseasesEn: ['Hypertension'],
  regularMedications: 'Amlodipine 5 mg วันละ 1 ครั้ง',
  emergencyContact: { name: 'สมศรี ใจดี', phone: '0898765432', relation: 'ภรรยา' },
  coverage: 'social_security',
  healthProfileCompleted: true,
  pdpa_accepted: true,
};

export const mockDoctor = {
  id: 'dr-54321',
  role: 'doctor',
  prefix: { th: 'นพ.', en: 'Dr.' },
  firstName: { th: 'ภาณุวัชร์', en: 'Phanuwat' },
  lastName: { th: 'รักษ์ดี', en: 'Rakdee' },
  licenseNo: 'ว.54321',
  email: 'doctor.phanuwat@carequeue.local',
  department: 'internal_medicine',
  specialty: { th: 'อายุรศาสตร์ทั่วไป โรคความดันโลหิตสูงและเบาหวาน', en: 'General internal medicine, hypertension & diabetes' },
  schedule: {
    days: [1, 2, 3], // Mon–Wed (0 = Sunday)
    start: '09:00',
    end: '12:00',
    minutesPerPatient: 15,
    maxPerHour: 4,
  },
  room: { th: 'ห้องตรวจ 3 อาคารผู้ป่วยนอก', en: 'Exam room 3, OPD building' },
};

export const mockAdmin = {
  id: 'ad-001',
  role: 'admin',
  firstName: { th: 'วิภา', en: 'Wipa' },
  lastName: { th: 'จัดการระบบ', en: 'Jadkarnrabob' },
  email: 'admin.wipa@carequeue.local',
  position: { th: 'เจ้าหน้าที่เวชระเบียนและผู้ดูแลระบบ', en: 'Medical records officer & system administrator' },
};

/** Reference data (not people) */
export const departments = [
  { id: 'internal_medicine', th: 'อายุรกรรม', en: 'Internal Medicine', keywords: ['ไข้', 'ไอ', 'เจ็บคอ', 'ความดัน', 'เบาหวาน', 'ปวดหัว', 'เวียนหัว', 'อ่อนเพลีย', 'ท้องเสีย', 'ปวดท้อง', 'หวัด', 'fever', 'cough', 'headache', 'diabetes', 'blood pressure', 'flu', 'dizzy', 'stomach'] },
  { id: 'dentistry', th: 'ทันตกรรม', en: 'Dentistry', keywords: ['ฟัน', 'เหงือก', 'ปวดฟัน', 'ขูดหินปูน', 'tooth', 'teeth', 'gum', 'dental'] },
  { id: 'pediatrics', th: 'กุมารเวชกรรม', en: 'Pediatrics', keywords: ['เด็ก', 'ลูก', 'ทารก', 'วัคซีนเด็ก', 'child', 'baby', 'kid', 'infant'] },
  { id: 'orthopedics', th: 'ออร์โธปิดิกส์', en: 'Orthopedics', keywords: ['กระดูก', 'ข้อ', 'ปวดหลัง', 'ปวดเข่า', 'เคล็ด', 'bone', 'joint', 'back pain', 'knee', 'sprain'] },
  { id: 'dermatology', th: 'ผิวหนัง', en: 'Dermatology', keywords: ['ผื่น', 'คัน', 'สิว', 'ผิว', 'rash', 'itch', 'acne', 'skin'] },
  { id: 'cardiology', th: 'หัวใจ', en: 'Cardiology', keywords: ['ใจสั่น', 'เจ็บหน้าอก', 'หัวใจ', 'แน่นหน้าอก', 'palpitation', 'chest pain', 'heart'] },
];

export const doctorPrefixes = [
  { value: 'นพ.', en: 'Dr. (M)' },
  { value: 'พญ.', en: 'Dr. (F)' },
  { value: 'ทพ.', en: 'Dent. (M)' },
  { value: 'ทพญ.', en: 'Dent. (F)' },
  { value: 'ภก.', en: 'Pharm. (M)' },
  { value: 'ภญ.', en: 'Pharm. (F)' },
  { value: 'พว.', en: 'RN' },
];

export const queueStatuses = ['waiting', 'in_exam', 'waiting_lab', 'waiting_pharmacy', 'no_show', 'done'];
