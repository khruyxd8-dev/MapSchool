export type BuildingCategory = 'all' | 'academic' | 'thai' | 'sports' | 'facility';

export interface CampusBuilding {
  id: string;
  nameTh: string;
  shortNameTh: string;
  category: Exclude<BuildingCategory, 'all'>;
  categoryLabelTh: string;
  zoneTh: string;
  floorsTh: string;
  descriptionTh: string;
  accentColor: string;
  position: [number, number, number];
  labelOffset: [number, number, number];
  cameraOffset: [number, number, number];
  targetOffset: [number, number, number];
}

export const SCHOOL_FULL_NAME =
  'โรงเรียนสาธิตมหาวิทยาลัยราชภัฏวไลยอลงกรณ์ ในพระบรมราชูปถัมภ์';

export const OVERVIEW_CAMERA = {
  position: [0, 62, 74] as [number, number, number],
  target: [0, 0, 4] as [number, number, number],
};

export const CATEGORY_FILTERS: { id: BuildingCategory; labelTh: string }[] = [
  { id: 'all', labelTh: 'ทั้งหมด' },
  { id: 'academic', labelTh: 'อาคารเรียน' },
  { id: 'thai', labelTh: 'เรือนไทยและจุดสำคัญ' },
  { id: 'sports', labelTh: 'สนามกีฬา' },
  { id: 'facility', labelTh: 'ส่วนกลาง' },
];

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'active-learning',
    nameTh: 'ตึก Active Learning สูง 6 ชั้น (ป.6)',
    shortNameTh: 'ตึก Active Learning (6 ชั้น)',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนประถมศึกษา (ฝั่งตะวันตก)',
    floorsTh: '6 ชั้น',
    descriptionTh:
      'อาคารเรียนสูง 6 ชั้น สีสันสดใส พร้อมห้องปฏิบัติการเรียนรู้เชิงรุกและโถงกิจกรรมสำหรับนักเรียนประถมศึกษา',
    accentColor: '#0ea5e9',
    position: [-38, 0, 28],
    labelOffset: [0, 15.5, 0],
    cameraOffset: [-15, 16, 22],
    targetOffset: [0, 5.5, 0],
  },
  {
    id: 'primary-ep',
    nameTh: 'อาคารเรียนประถม EP 6 ชั้น และห้องพยาบาล',
    shortNameTh: 'ตึกประถม EP (6 ชั้น)',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนประถมศึกษา (ด้านหน้า)',
    floorsTh: '6 ชั้น',
    descriptionTh:
      'อาคารเรียนหลักสูตรภาคภาษาอังกฤษ (English Program) สูง 6 ชั้น เชื่อมต่อกับห้องพยาบาลประจำโรงเรียน',
    accentColor: '#3b82f6',
    position: [-14, 0, 21],
    labelOffset: [0, 14.5, 0],
    cameraOffset: [12, 14, 20],
    targetOffset: [0, 5, 0],
  },
  {
    id: 'primary-iep',
    nameTh: 'อาคารเรียนประถม IEP 6 ชั้น',
    shortNameTh: 'ตึกประถม IEP (6 ชั้น)',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนประถมศึกษา (ด้านใต้)',
    floorsTh: '6 ชั้น',
    descriptionTh:
      'อาคารเรียนหลักสูตร Intensive English Program สูง 6 ชั้น ตั้งอยู่ติดแนวรั้วดอกไม้หน้าโรงเรียน',
    accentColor: '#6366f1',
    position: [-14, 0, 35],
    labelOffset: [0, 14.5, 0],
    cameraOffset: [10, 14, 20],
    targetOffset: [0, 5, 0],
  },
  {
    id: 'thai-pavilion',
    nameTh: 'ศาลาเรือนไทย (เรือนเจ้าฟ้า)',
    shortNameTh: 'ศาลาเรือนไทย',
    category: 'thai',
    categoryLabelTh: 'เรือนไทยและจุดสำคัญ',
    zoneTh: 'โซนกลางโรงเรียน (ริมสระน้ำ)',
    floorsTh: 'เรือนไทยยกใต้ถุนสูง',
    descriptionTh:
      'สถาปัตยกรรมเรือนไทยไม้สักทองอันสง่างาม พร้อมช่อฟ้าใบระกาและโป๊ะท่าน้ำยื่นสู่สระน้ำกลางโรงเรียน',
    accentColor: '#ea580c',
    position: [-27, 0, -13],
    labelOffset: [0, 10.5, 0],
    cameraOffset: [14, 11, 17],
    targetOffset: [0, 3, 0],
  },
  {
    id: 'school-pond',
    nameTh: 'สระน้ำและน้ำพุกลางโรงเรียน',
    shortNameTh: 'สระน้ำ',
    category: 'thai',
    categoryLabelTh: 'เรือนไทยและจุดสำคัญ',
    zoneTh: 'โซนกลางโรงเรียน',
    floorsTh: 'ภูมิทัศน์กลางแจ้ง',
    descriptionTh:
      'สระน้ำใสสะอาดพร้อมน้ำพุและกอบัวสีชมพู เชื่อมต่อกับโป๊ะท่าน้ำของศาลาเรือนไทย ช่วยสร้างบรรยากาศร่มรื่น',
    accentColor: '#06b6d4',
    position: [-4, 0, -9],
    labelOffset: [0, 6.2, 0],
    cameraOffset: [12, 12, 16],
    targetOffset: [0, 1, 0],
  },
  {
    id: 'octagonal-pavilion',
    nameTh: 'ศาลา 8 เหลี่ยม',
    shortNameTh: 'ศาลา 8 เหลี่ยม',
    category: 'thai',
    categoryLabelTh: 'เรือนไทยและจุดสำคัญ',
    zoneTh: 'โซนสวนฝั่งตะวันตกเฉียงเหนือ',
    floorsTh: 'ศาลาพักผ่อน 1 ชั้น',
    descriptionTh:
      'ศาลาทรงแปดเหลี่ยมหลังคาซ้อนชั้น ร่มรื่นด้วยต้นไม้ใหญ่ สำหรับพักผ่อนและทำกิจกรรมกลุ่มย่อย',
    accentColor: '#14b8a6',
    position: [-40, 0, -28],
    labelOffset: [0, 8.2, 0],
    cameraOffset: [10, 9, 13],
    targetOffset: [0, 2.2, 0],
  },
  {
    id: 'star-dome',
    nameTh: 'โดมดาว 8 เหลี่ยม',
    shortNameTh: 'โดมดาว 8 เหลี่ยม',
    category: 'thai',
    categoryLabelTh: 'เรือนไทยและจุดสำคัญ',
    zoneTh: 'โซนสวนด้านเหนือ',
    floorsTh: 'อาคารโดมดาราศาสตร์',
    descriptionTh:
      'อาคารทรงแปดเหลี่ยมยอดโดมสีฟ้าสดใส ประดับสัญลักษณ์ดวงดาว ใช้เป็นแหล่งเรียนรู้ดาราศาสตร์และกิจกรรมสร้างสรรค์',
    accentColor: '#2563eb',
    position: [-23, 0, -28],
    labelOffset: [0, 9, 0],
    cameraOffset: [10, 10, 14],
    targetOffset: [0, 2.5, 0],
  },
  {
    id: 'petanque-court',
    nameTh: 'สนามเปตอง',
    shortNameTh: 'สนามเปตอง',
    category: 'sports',
    categoryLabelTh: 'สนามกีฬา',
    zoneTh: 'โซนกีฬาด้านเหนือ',
    floorsTh: 'ลานกีฬากลางแจ้ง',
    descriptionTh:
      'สนามเปตองมาตรฐานพื้นทรายอัดแน่น พร้อมเส้นแบ่งช่องสนามและม้านั่งสำหรับฝึกซ้อมและแข่งขัน',
    accentColor: '#d97706',
    position: [-5, 0, -28],
    labelOffset: [0, 5.2, 0],
    cameraOffset: [8, 11, 14],
    targetOffset: [0, 0.5, 0],
  },
  {
    id: 'multipurpose-dome',
    nameTh: 'สนามอเนกประสงค์',
    shortNameTh: 'สนามอเนกประสงค์',
    category: 'sports',
    categoryLabelTh: 'สนามกีฬา',
    zoneTh: 'โซนกีฬาด้านเหนือ',
    floorsTh: 'หลังคาโดมคลุมสนาม',
    descriptionTh:
      'ลานกีฬาอเนกประสงค์ในร่มหลังคาโค้งสีฟ้า สนามพื้นเขียวสำหรับฟุตซอล บาสเกตบอล และกิจกรรมกลางแจ้ง',
    accentColor: '#10b981',
    position: [11, 0, -28],
    labelOffset: [0, 8.8, 0],
    cameraOffset: [12, 12, 18],
    targetOffset: [0, 2.2, 0],
  },
  {
    id: 'management-building',
    nameTh: 'ตึกการจัดการ',
    shortNameTh: 'ตึกการจัดการ',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนตะวันออกเฉียงเหนือ',
    floorsTh: '3 ชั้น',
    descriptionTh:
      'อาคารสำนักงานบริหารและการจัดการหลักสูตร ตั้งอยู่ฝั่งตะวันออกเฉียงเหนือใกล้ถนนพหลโยธิน',
    accentColor: '#0284c7',
    position: [33, 0, -26],
    labelOffset: [0, 10.5, 0],
    cameraOffset: [-12, 12, 18],
    targetOffset: [0, 3.2, 0],
  },
  {
    id: 'secondary-dome',
    nameTh: 'อาคารโดมมัธยม (ตึกอำนวยการมัธยม)',
    shortNameTh: 'อาคารโดมมัธยม',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนมัธยมศึกษา (ฝั่งถนนพหลโยธิน)',
    floorsTh: 'อาคารโดมและอำนวยการ 2 ชั้น',
    descriptionTh:
      'ศูนย์กลางกิจกรรมและงานอำนวยการระดับมัธยมศึกษา พร้อมลานโดมอเนกประสงค์สำหรับเข้าแถวและจัดนิทรรศการ',
    accentColor: '#8b5cf6',
    position: [23, 0, -3],
    labelOffset: [0, 9.8, 0],
    cameraOffset: [-12, 11, 16],
    targetOffset: [0, 2.8, 0],
  },
  {
    id: 'teachers-lounge',
    nameTh: 'ห้องพักครูมัธยม (ภาษาไทย)',
    shortNameTh: 'ห้องพักครูมัธยม',
    category: 'facility',
    categoryLabelTh: 'ส่วนกลาง',
    zoneTh: 'โซนมัธยมศึกษา (ฝั่งตะวันออก)',
    floorsTh: '1 ชั้น',
    descriptionTh:
      'อาคารพักครูกลุ่มสาระการเรียนรู้ภาษาไทยและคณาจารย์ระดับมัธยมศึกษา บรรยากาศอบอุ่นเป็นกันเอง',
    accentColor: '#ec4899',
    position: [40, 0, -3],
    labelOffset: [0, 7.2, 0],
    cameraOffset: [-11, 9, 13],
    targetOffset: [0, 1.8, 0],
  },
  {
    id: 'secondary-classroom',
    nameTh: 'ตึกเรียนมัธยม',
    shortNameTh: 'ตึกเรียนมัธยม',
    category: 'academic',
    categoryLabelTh: 'อาคารเรียน',
    zoneTh: 'โซนมัธยมศึกษา (ฝั่งถนนพหลโยธิน)',
    floorsTh: '3 ชั้น',
    descriptionTh:
      'อาคารเรียนระดับมัธยมศึกษาตอนต้นและตอนปลาย สูง 3 ชั้น หลังคาสีน้ำเงินสด พร้อมระเบียงทางเดินกว้างขวาง',
    accentColor: '#2563eb',
    position: [23, 0, 14],
    labelOffset: [0, 10.5, 0],
    cameraOffset: [-13, 12, 17],
    targetOffset: [0, 3.2, 0],
  },
  {
    id: 'secondary-library',
    nameTh: 'ห้องสมุดมัธยม',
    shortNameTh: 'ห้องสมุดมัธยม',
    category: 'facility',
    categoryLabelTh: 'ส่วนกลาง',
    zoneTh: 'โซนมัธยมศึกษา (ติดถนนพหลโยธิน)',
    floorsTh: '2 ชั้น',
    descriptionTh:
      'ห้องสมุดและศูนย์ค้นคว้าความรู้ระดับมัธยมศึกษา โดดเด่นด้วยหน้าต่างกระจกบานใหญ่รับแสงธรรมชาติ',
    accentColor: '#0d9488',
    position: [40, 0, 14],
    labelOffset: [0, 8.8, 0],
    cameraOffset: [-12, 10, 15],
    targetOffset: [0, 2.5, 0],
  },
  {
    id: 'secondary-canteen',
    nameTh: 'โรงอาหาร 2 ชั้น (มัธยม)',
    shortNameTh: 'โรงอาหาร 2 ชั้น (มัธยม)',
    category: 'facility',
    categoryLabelTh: 'ส่วนกลาง',
    zoneTh: 'โซนใต้ (ฝั่งตะวันออก)',
    floorsTh: '2 ชั้น โปร่งโล่ง',
    descriptionTh:
      'โรงอาหาร 2 ชั้นโปร่งสบาย รองรับนักเรียนและบุคลากร พร้อมร้านอาหารหลากหลายและที่นั่งทั้งชั้นบนและชั้นล่าง',
    accentColor: '#f59e0b',
    position: [28, 0, 35],
    labelOffset: [0, 9.2, 0],
    cameraOffset: [12, 10, 17],
    targetOffset: [0, 2.6, 0],
  },
  {
    id: 'spirit-house',
    nameTh: 'ศาลพระภูมิและป้ายโรงเรียน',
    shortNameTh: 'ศาลพระภูมิ · ป้ายโรงเรียน',
    category: 'thai',
    categoryLabelTh: 'เรือนไทยและจุดสำคัญ',
    zoneTh: 'ถนนหน้าโรงเรียน',
    floorsTh: 'จุดสักการะและป้ายหน้าโรงเรียน',
    descriptionTh:
      'ศาลพระภูมิประจำโรงเรียนบริเวณหัวมุมถนนหน้าโรงเรียน พร้อมป้ายชื่อโรงเรียนสาธิตฯ และสวนดอกไม้สีสันสดใส',
    accentColor: '#eab308',
    position: [5, 0, 16],
    labelOffset: [0, 6.2, 0],
    cameraOffset: [8, 7.5, 12],
    targetOffset: [-2, 1.5, 0],
  },
  {
    id: 'guardhouse',
    nameTh: 'ป้อม รปภ. (ทางเข้ามหาวิทยาลัย)',
    shortNameTh: 'ป้อม รปภ.',
    category: 'facility',
    categoryLabelTh: 'ส่วนกลาง',
    zoneTh: 'ประตูฝั่งทางเข้ามหาวิทยาลัย (ตะวันตก)',
    floorsTh: '1 ชั้น',
    descriptionTh:
      'ป้อมรักษาความปลอดภัยบริเวณทางเข้าฝั่งมหาวิทยาลัย พร้อมไม้กั้นจราจรและไฟส่องสว่างตลอดคืน',
    accentColor: '#ef4444',
    position: [-46, 0, -32],
    labelOffset: [0, 6.5, 0],
    cameraOffset: [10, 8, 12],
    targetOffset: [0, 1.8, 0],
  },
];
