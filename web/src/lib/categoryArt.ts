const urls = import.meta.glob<string>('../assets/categories/*.webp', { eager: true, query: '?url', import: 'default' })

export const ICON_GROUPS = {
  food: 'อาหาร', travel: 'เดินทาง', home: 'บ้านและบิล', shopping: 'ช้อปปิ้ง', health: 'สุขภาพ',
  family: 'ครอบครัวและสัตว์เลี้ยง', work: 'เรียนและงาน', fun: 'บันเทิง', money: 'การเงินและอื่นๆ',
} as const
export type IconGroup = keyof typeof ICON_GROUPS

/** `words` are extra things people may type to find the picture. */
export interface IconArt { name: string; group: IconGroup; bar: string; tint: string; words: string }

/**
 * Every picture a category can use: the strong colour (bars) and the pale one (tile behind the icon, chips).
 * The id is saved with the category and is also the file name, so never rename or remove one.
 * The first 12 are the default categories and carry their names. New pictures come from scripts/icons.
 */
export const CATEGORY_ART: Record<string, IconArt> = {
  food: { name: 'อาหาร', group: 'food', bar: '#ff8a3d', tint: '#ffebdd', words: 'ข้าวปั้น ข้าว กิน มื้อ' },
  travel: { name: 'เดินทาง', group: 'travel', bar: '#3d8bf2', tint: '#dfedff', words: 'รถเมล์ รถบัส รถตู้' },
  shopping: { name: 'ช้อปปิ้ง', group: 'shopping', bar: '#f5b914', tint: '#fff3cc', words: 'กระเป๋า ถุง ซื้อของ' },
  family: { name: 'ครอบครัว', group: 'family', bar: '#ff6aa2', tint: '#ffe3ee', words: 'หัวใจ รัก แฟน พ่อ แม่' },
  trip: { name: 'ท่องเที่ยว', group: 'travel', bar: '#7c5cf5', tint: '#e9e3ff', words: 'กระเป๋าเดินทาง เที่ยว โรงแรม' },
  debt: { name: 'หนี้', group: 'money', bar: '#e5484d', tint: '#ffe1e1', words: 'บัตรเครดิต ผ่อน' },
  saving: { name: 'เงินออม', group: 'money', bar: '#2ec4a0', tint: '#d8f5ec', words: 'หมู กระปุก ออมสิน เก็บเงิน' },
  subscription: { name: 'สมาชิก/บันเทิง', group: 'fun', bar: '#14b3d1', tint: '#d9f5fa', words: 'ทีวี หนัง ซีรีส์ รายเดือน' },
  other: { name: 'รายจ่ายอื่นๆ', group: 'money', bar: '#b79ae8', tint: '#f1eafc', words: 'ดาว ทั่วไป' },
  salary: { name: 'เงินเดือน', group: 'money', bar: '#2ec4a0', tint: '#d8f5ec', words: 'ถุงเงิน โบนัส' },
  side: { name: 'รายได้เสริม', group: 'money', bar: '#e0a10a', tint: '#fff1bf', words: 'เหรียญ เงิน ขายของ' },
  owed: { name: 'เงินค้าง', group: 'money', bar: '#f0703c', tint: '#ffe9de', words: 'กระเป๋าตัง กระเป๋าสตางค์ คืนเงิน' },

  coffee: { name: 'กาแฟ', group: 'food', bar: '#b06a3c', tint: '#f6e6da', words: 'คาเฟ่ ชา ลาเต้' },
  'bubble-tea': { name: 'ชานม', group: 'food', bar: '#cf9350', tint: '#f9eddd', words: 'ชาไข่มุก น้ำหวาน เครื่องดื่ม' },
  airplane: { name: 'เครื่องบิน', group: 'travel', bar: '#5aa2f7', tint: '#e3efff', words: 'ตั๋ว บิน ต่างประเทศ' },
  house: { name: 'บ้าน', group: 'home', bar: '#ee5a62', tint: '#ffe4e4', words: 'ค่าเช่า ค่าห้อง หอ คอนโด' },
  shirt: { name: 'เสื้อ', group: 'shopping', bar: '#12b3c6', tint: '#d9f4f7', words: 'เสื้อผ้า แฟชั่น' },
  dumbbell: { name: 'ดัมเบล', group: 'health', bar: '#25bd8e', tint: '#d8f5ec', words: 'ฟิตเนส ยิม ออกกำลังกาย' },
  cat: { name: 'แมว', group: 'family', bar: '#ff7a3c', tint: '#ffe9de', words: 'สัตว์เลี้ยง ทาส' },
  dog: { name: 'หมา', group: 'family', bar: '#dc9f57', tint: '#fcf0e0', words: 'สุนัข สัตว์เลี้ยง' },
  flower: { name: 'ดอกไม้', group: 'family', bar: '#ff6aa6', tint: '#ffe3ee', words: 'ต้นไม้ สวน' },
  gamepad: { name: 'จอยเกม', group: 'fun', bar: '#7f5cf6', tint: '#e9e3ff', words: 'เกม เติมเกม' },
  camera: { name: 'กล้อง', group: 'fun', bar: '#6fb6d6', tint: '#e4f3fa', words: 'ถ่ายรูป งานอดิเรก' },
  gift: { name: 'กล่องของขวัญ', group: 'money', bar: '#f0559a', tint: '#ffe3ee', words: 'วันเกิด ปีใหม่ ให้' },

  noodles: { name: 'ก๋วยเตี๋ยว', group: 'food', bar: '#e2574c', tint: '#ffe5e1', words: 'ราเมน บะหมี่ เส้น' },
  cake: { name: 'เค้ก', group: 'food', bar: '#f45c98', tint: '#ffe3ee', words: 'ขนม ของหวาน เบเกอรี่ วันเกิด' },
  fruit: { name: 'ผลไม้', group: 'food', bar: '#ea4f58', tint: '#ffe4e4', words: 'แอปเปิล ผัก สุขภาพ' },
  'ice-cream': { name: 'ไอศกรีม', group: 'food', bar: '#ff7fb0', tint: '#ffe6f0', words: 'ไอติม ของหวาน' },
  pizza: { name: 'พิซซ่า', group: 'food', bar: '#efa51c', tint: '#fff1cf', words: 'ฟาสต์ฟู้ด เดลิเวอรี สั่งอาหาร' },
  hotpot: { name: 'หม้อชาบู', group: 'food', bar: '#f0703c', tint: '#ffe9de', words: 'สุกี้ หมูกระทะ บุฟเฟต์ ปาร์ตี้' },

  car: { name: 'รถยนต์', group: 'travel', bar: '#e5484d', tint: '#ffe1e1', words: 'ค่ารถ ผ่อนรถ แท็กซี่ ประกันรถ' },
  motorbike: { name: 'มอเตอร์ไซค์', group: 'travel', bar: '#12a9bb', tint: '#d9f4f7', words: 'วิน สกู๊ตเตอร์ ไรเดอร์' },
  train: { name: 'รถไฟฟ้า', group: 'travel', bar: '#22ad82', tint: '#d8f5ec', words: 'รถไฟ บีทีเอส bts mrt' },
  bicycle: { name: 'จักรยาน', group: 'travel', bar: '#f57a35', tint: '#ffe9de', words: 'ปั่น' },
  fuel: { name: 'ปั๊มน้ำมัน', group: 'travel', bar: '#d9434f', tint: '#ffe3e4', words: 'เติมน้ำมัน แก๊ส ชาร์จรถ' },
  parking: { name: 'ที่จอดรถ', group: 'travel', bar: '#3c7fe8', tint: '#e0ecff', words: 'ค่าจอด ทางด่วน' },

  key: { name: 'กุญแจ', group: 'home', bar: '#e9ab12', tint: '#fff3cc', words: 'ค่าเช่า มัดจำ' },
  bulb: { name: 'หลอดไฟ', group: 'home', bar: '#f2b41a', tint: '#fff4d0', words: 'ค่าไฟ ไฟฟ้า' },
  water: { name: 'หยดน้ำ', group: 'home', bar: '#3d8bf2', tint: '#dfedff', words: 'ค่าน้ำ ประปา น้ำดื่ม' },
  wifi: { name: 'ไวไฟ', group: 'home', bar: '#4a86ee', tint: '#e2ecff', words: 'เน็ต อินเทอร์เน็ต ค่าเน็ต wi-fi' },
  sofa: { name: 'โซฟา', group: 'home', bar: '#7a58ee', tint: '#e9e3ff', words: 'เฟอร์นิเจอร์ ของแต่งบ้าน' },
  washer: { name: 'เครื่องซักผ้า', group: 'home', bar: '#5b9fd8', tint: '#e2f0fb', words: 'ซักรีด เครื่องใช้ไฟฟ้า' },
  tools: { name: 'เครื่องมือช่าง', group: 'home', bar: '#e0880f', tint: '#ffefd6', words: 'ซ่อม ค้อน ช่าง' },

  sneaker: { name: 'รองเท้า', group: 'shopping', bar: '#3a80ec', tint: '#e0ecff', words: 'ผ้าใบ วิ่ง' },
  lipstick: { name: 'ลิปสติก', group: 'shopping', bar: '#f0559a', tint: '#ffe3ee', words: 'เครื่องสำอาง สกินแคร์ ความงาม' },
  basket: { name: 'ตะกร้า', group: 'shopping', bar: '#df4650', tint: '#ffe3e4', words: 'ตลาด ของใช้ ซูเปอร์ ของชำ' },
  ring: { name: 'แหวน', group: 'shopping', bar: '#e3a512', tint: '#fff2c9', words: 'เครื่องประดับ ทอง เพชร แต่งงาน' },
  parcel: { name: 'กล่องพัสดุ', group: 'shopping', bar: '#c98544', tint: '#f9ebdb', words: 'ค่าส่ง ออนไลน์ ขนส่ง' },
  glasses: { name: 'แว่นตา', group: 'shopping', bar: '#ee5f9b', tint: '#ffe4ef', words: 'แว่นกันแดด คอนแทคเลนส์' },

  pill: { name: 'ยา', group: 'health', bar: '#e8505a', tint: '#ffe4e4', words: 'วิตามิน อาหารเสริม ร้านยา' },
  tooth: { name: 'ฟัน', group: 'health', bar: '#6aaed6', tint: '#e0f1fa', words: 'หมอฟัน จัดฟัน ทันตกรรม' },
  'first-aid': { name: 'กระเป๋าพยาบาล', group: 'health', bar: '#23b286', tint: '#d8f5ec', words: 'หมอ โรงพยาบาล ค่ารักษา ประกัน' },
  soap: { name: 'สบู่', group: 'health', bar: '#12a9bb', tint: '#d9f4f7', words: 'ของใช้ส่วนตัว แชมพู อาบน้ำ' },
  scissors: { name: 'กรรไกรตัดผม', group: 'health', bar: '#ee5f9b', tint: '#ffe4ef', words: 'ทำผม ร้านเสริมสวย ทำเล็บ' },

  paw: { name: 'อุ้งเท้า', group: 'family', bar: '#f57a35', tint: '#ffe9de', words: 'สัตว์เลี้ยง สัตวแพทย์ อาหารสัตว์' },
  'baby-bottle': { name: 'ขวดนม', group: 'family', bar: '#f56fa2', tint: '#ffe6f0', words: 'ลูก เด็ก ผ้าอ้อม' },
  teddy: { name: 'ตุ๊กตาหมี', group: 'family', bar: '#b97a45', tint: '#f7e8d9', words: 'ของเล่น ลูก เด็ก' },

  book: { name: 'หนังสือ', group: 'work', bar: '#3c7fe8', tint: '#e0ecff', words: 'อ่าน เรียน นิยาย' },
  pencil: { name: 'ดินสอ', group: 'work', bar: '#e9ab12', tint: '#fff3cc', words: 'เครื่องเขียน วาดรูป' },
  graduation: { name: 'หมวกรับปริญญา', group: 'work', bar: '#7a58ee', tint: '#e9e3ff', words: 'ค่าเทอม เรียน คอร์ส มหาวิทยาลัย' },
  laptop: { name: 'แล็ปท็อป', group: 'work', bar: '#5a86d8', tint: '#e4ecfb', words: 'คอม โน้ตบุ๊ก อุปกรณ์ ฟรีแลนซ์' },
  briefcase: { name: 'กระเป๋าทำงาน', group: 'work', bar: '#a8653a', tint: '#f6e6da', words: 'งาน ธุรกิจ ออฟฟิศ' },
  phone: { name: 'มือถือ', group: 'work', bar: '#8b5fd6', tint: '#eee6fb', words: 'โทรศัพท์ ค่าโทร เติมเงิน แอป' },

  headphones: { name: 'หูฟัง', group: 'fun', bar: '#7f5cf6', tint: '#e9e3ff', words: 'เพลง ดนตรี' },
  ticket: { name: 'ตั๋วหนัง', group: 'fun', bar: '#eda913', tint: '#fff1cc', words: 'โรงหนัง คอนเสิร์ต บัตร' },
  ball: { name: 'ลูกบอล', group: 'fun', bar: '#6b4a63', tint: '#efe6ec', words: 'ฟุตบอล กีฬา' },
  microphone: { name: 'ไมโครโฟน', group: 'fun', bar: '#ee5f9b', tint: '#ffe4ef', words: 'คาราโอเกะ ร้องเพลง' },

  chart: { name: 'กราฟหุ้น', group: 'money', bar: '#23b286', tint: '#d8f5ec', words: 'ลงทุน กองทุน คริปโต' },
  bank: { name: 'ธนาคาร', group: 'money', bar: '#3d86ee', tint: '#e0ecff', words: 'ดอกเบี้ย ค่าธรรมเนียม กู้' },
  umbrella: { name: 'ร่ม', group: 'money', bar: '#e8505a', tint: '#ffe4e4', words: 'ประกัน ฉุกเฉิน สำรอง' },
  candle: { name: 'เทียนทำบุญ', group: 'money', bar: '#ef8a2c', tint: '#ffeeda', words: 'วัด บริจาค ทำบุญ' },
  receipt: { name: 'ใบเสร็จ', group: 'money', bar: '#e56a9a', tint: '#fde8f0', words: 'ภาษี บิล ค่าใช้จ่าย' },
}

/** Art for an icon id; one this build doesn't know (saved by a newer version) shows as "other". */
export function categoryArt(icon: string) {
  const k = Object.hasOwn(CATEGORY_ART, icon) ? icon : 'other'
  return { ...CATEGORY_ART[k], src: urls[`../assets/categories/${k}.webp`] }
}

/** Icon ids for the picker, by group. Groups with nothing to show are left out. */
export function findIcons(query = ''): { group: IconGroup; label: string; icons: string[] }[] {
  const q = query.trim().toLowerCase()
  return (Object.keys(ICON_GROUPS) as IconGroup[]).map((group) => ({
    group, label: ICON_GROUPS[group],
    icons: Object.keys(CATEGORY_ART).filter((id) => {
      const a = CATEGORY_ART[id]
      return a.group === group && (!q || `${id} ${a.name} ${a.words} ${ICON_GROUPS[group]}`.toLowerCase().includes(q))
    }),
  })).filter((g) => g.icons.length > 0)
}
