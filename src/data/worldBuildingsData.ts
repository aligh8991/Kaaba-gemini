// src/data/worldBuildingsData.ts
import { CornerBuildingDef, InteriorStationDef, RoomId } from '../types/project';

/**
 * Four corner buildings around the open Mataf courtyard:
 * - NW (top-left): Quran Center
 * - NE (top-right): Library
 * - SW (bottom-left): Prayer Education Hall
 * - SE (bottom-right): Islamic History Hall
 */
export const CORNER_BUILDINGS: CornerBuildingDef[] = [
  {
    id: 'bldg_quran_nw',
    roomId: 'quran_center',
    corner: 'nw',
    name_en: 'Quran Center',
    name_ar: 'مركز القرآن الكريم',
    x: 92,
    y: 92,
    w: 176,
    h: 136,
    doorX: 180,
    doorY: 242,
    enterRadius: 44
  },
  {
    id: 'bldg_library_ne',
    roomId: 'library',
    corner: 'ne',
    name_en: 'Library',
    name_ar: 'المكتبة',
    x: 852,
    y: 92,
    w: 176,
    h: 136,
    doorX: 940,
    doorY: 242,
    enterRadius: 44
  },
  {
    id: 'bldg_prayer_sw',
    roomId: 'prayer_hall',
    corner: 'sw',
    name_en: 'Prayer Hall',
    name_ar: 'قاعة الصلاة',
    x: 92,
    y: 892,
    w: 176,
    h: 136,
    doorX: 180,
    doorY: 878,
    enterRadius: 44
  },
  {
    id: 'bldg_history_se',
    roomId: 'history_hall',
    corner: 'se',
    name_en: 'Islamic History',
    name_ar: 'التاريخ الإسلامي',
    x: 852,
    y: 892,
    w: 176,
    h: 136,
    doorX: 940,
    doorY: 878,
    enterRadius: 44
  }
];

export const INTERIOR_STATIONS: Record<Exclude<RoomId, 'courtyard'>, InteriorStationDef[]> = {
  quran_center: [
    {
      id: 'st_mushaf_lectern',
      title_en: 'Uthmani Hafs Lectern',
      title_ar: 'منصة المصحف العثماني',
      x: 240,
      y: 190,
      radius: 44,
      module: 'quran_center'
    },
    {
      id: 'st_quran_search',
      title_en: 'Verse & Topic Index',
      title_ar: 'فهرس الآيات والموضوعات',
      x: 520,
      y: 190,
      radius: 44,
      module: 'encyclopedia'
    }
  ],
  library: [
    {
      id: 'st_library_search',
      title_en: 'Encyclopedia Archive Desk',
      title_ar: 'مكتب أرشيف الموسوعة',
      x: 250,
      y: 200,
      radius: 44,
      module: 'encyclopedia'
    },
    {
      id: 'st_library_quran',
      title_en: 'Mushaf Reference Shelf',
      title_ar: 'رف مراجع المصحف',
      x: 510,
      y: 200,
      radius: 44,
      module: 'quran_center'
    }
  ],
  prayer_hall: [
    {
      id: 'st_prayer_lessons',
      title_en: 'Salah & Wudu Study Board',
      title_ar: 'لوحة دراسة الصلاة والوضوء',
      x: 240,
      y: 190,
      radius: 44,
      module: 'prayer_education'
    },
    {
      id: 'st_prayer_history',
      title_en: 'Qiblah & Haram Context',
      title_ar: 'سياق القبلة والحرم',
      x: 520,
      y: 190,
      radius: 44,
      module: 'islamic_history'
    }
  ],
  history_hall: [
    {
      id: 'st_history_timeline',
      title_en: 'Chronicles & Architecture Stand',
      title_ar: 'منصة التاريخ والعمارة',
      x: 240,
      y: 190,
      radius: 44,
      module: 'islamic_history'
    },
    {
      id: 'st_history_library',
      title_en: 'Historical Reference Archive',
      title_ar: 'أرشيف المراجع التاريخية',
      x: 520,
      y: 190,
      radius: 44,
      module: 'encyclopedia'
    }
  ]
};
