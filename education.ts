// Algerian school structure: 5 primary, 4 middle, 3 secondary years.
export const LEVELS = [
  ...[1, 2, 3, 4, 5].map((l) => ({ v: `primary-${l}`, label: `السنة ${l} ابتدائي` })),
  ...[1, 2, 3, 4].map((l) => ({ v: `middle-${l}`, label: `السنة ${l} متوسط` })),
  ...[1, 2, 3].map((l) => ({ v: `secondary-${l}`, label: `السنة ${l} ثانوي` })),
];
export const STREAMS = ["جذع مشترك علوم وتكنولوجيا", "جذع مشترك آداب", "علوم تجريبية", "رياضيات",
  "تقني رياضي", "تسيير واقتصاد", "آداب وفلسفة", "لغات أجنبية"];
