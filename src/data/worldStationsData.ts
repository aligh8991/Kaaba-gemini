// src/data/worldStationsData.ts
import { WorldInteractionRecord } from '../types/project';

/**
 * Interactive educational stations placed around the courtyard perimeter/zones.
 * No fictional buildings are inserted inside the central Mataf courtyard.
 */
export const WORLD_INTERACTION_STATIONS: WorldInteractionRecord[] = [
  {
    id: 'station_quran_center',
    map_object_id: 'quran_station_north_east',
    interaction_type: 'station',
    display_name_en: 'Quran Center (Uthmani Hafs)',
    display_name_ar: 'مركز القرآن الكريم (حفص العثماني)',
    world_x: 760,
    world_y: 460,
    interaction_radius: 68,
    presentation_type: 'fullscreen',
    target_module: 'quran_center'
  },
  {
    id: 'station_prayer_education',
    map_object_id: 'prayer_station_south_east',
    interaction_type: 'station',
    display_name_en: 'Prayer Education Station',
    display_name_ar: 'محطة تعليم الصلاة',
    world_x: 760,
    world_y: 780,
    interaction_radius: 68,
    presentation_type: 'fullscreen',
    target_module: 'prayer_education'
  },
  {
    id: 'station_encyclopedia_index',
    map_object_id: 'encyclopedia_station_south_west',
    interaction_type: 'station',
    display_name_en: 'Courtyard Encyclopedia & Search',
    display_name_ar: 'فهرس الموسوعة والبحث',
    world_x: 340,
    world_y: 780,
    interaction_radius: 68,
    presentation_type: 'fullscreen',
    target_module: 'encyclopedia'
  }
];
