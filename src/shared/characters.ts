import type { CategoryMeta, CharacterDef } from './types';

export const TABLE_SURFACE_URL = '/src/assets/images/table_moroccan_salon_1798299066704.jpg';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'tea_master',
    name: 'مول أتاي',
    title: 'حكيم القهوة',
    accent: '#D99B26',
    ringColor: '#F2C96B',
    imageUrl: '/src/assets/images/char_tea_master_1798299069314.jpg',
  },
  {
    id: 'atlas_lion',
    name: 'المشجعة',
    title: 'روح الملاعب',
    accent: '#C8372D',
    ringColor: '#F07167',
    imageUrl: '/src/assets/images/char_atlas_lion_1798299067537.jpg',
  },
  {
    id: 'philosopher',
    name: 'الفيلسوف',
    title: 'صاحب المنطق',
    accent: '#3B6EA5',
    ringColor: '#7FB2E5',
    imageUrl: '/src/assets/images/char_philosopher_1798299068021.jpg',
  },
  {
    id: 'gnawa',
    name: 'كناوي',
    title: 'إيقاع الجلسة',
    accent: '#C97A2B',
    ringColor: '#F4B860',
    imageUrl: '/src/assets/images/char_gnawa_musician_1798299068888.jpg',
  },
  {
    id: 'explorer',
    name: 'الرحّالة',
    title: 'دليلة الصحراء',
    accent: '#2D5DA1',
    ringColor: '#8AB4F8',
    imageUrl: '/src/assets/images/char_desert_explorer_1798299067773.jpg',
  },
  {
    id: 'chef',
    name: 'الشيف الفاسي',
    title: 'سيد الطاجين',
    accent: '#B56B2A',
    ringColor: '#E9AE72',
    svgKind: 'chef',
  },
  {
    id: 'poet',
    name: 'الزجّال',
    title: 'شاعر الحومة',
    accent: '#7A4988',
    ringColor: '#C595D6',
    svgKind: 'poet',
  },
  {
    id: 'strategist',
    name: 'المحلّلة',
    title: 'عين السياسة',
    accent: '#1E8267',
    ringColor: '#5ED3B0',
    svgKind: 'strategist',
  },
];

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'morocco',
    label: 'المغرب',
    shortLabel: 'مغربية',
    color: '#C8372D',
    bgClass: 'bg-[#C8372D]',
    description: 'مدن، تاريخ، تقاليد، جغرافيا ومطبخ مغربي',
  },
  {
    id: 'sports',
    label: 'رياضة',
    shortLabel: 'رياضة',
    color: '#108A65',
    bgClass: 'bg-[#108A65]',
    description: 'كرة القدم المغربية والعالمية والأولمبياد',
  },
  {
    id: 'politics',
    label: 'سياسة',
    shortLabel: 'سياسة',
    color: '#2E5B88',
    bgClass: 'bg-[#2E5B88]',
    description: 'تاريخ سياسي، منظمات دولية ودساتير',
  },
  {
    id: 'philosophy',
    label: 'فلسفة',
    shortLabel: 'فلسفة',
    color: '#6D487D',
    bgClass: 'bg-[#6D487D]',
    description: 'مفكرون كبار، أفكار ومدارس فلسفية',
  },
  {
    id: 'culture',
    label: 'أدب وفن',
    shortLabel: 'ثقافية',
    color: '#B86E1D',
    bgClass: 'bg-[#B86E1D]',
    description: 'أدب، سينما، موسيقى وفنون عالمية وعربية',
  },
  {
    id: 'general',
    label: 'ثقافة عامة',
    shortLabel: 'عامة',
    color: '#3F6B4B',
    bgClass: 'bg-[#3F6B4B]',
    description: 'علوم، جغرافيا، اختراعات ومعلومات متنوعة',
  },
];

export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export function getCategoryMeta(id: string): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
