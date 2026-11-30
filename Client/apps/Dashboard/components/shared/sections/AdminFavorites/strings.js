export const FAV_STRINGS = {
  en: {
    title: 'Favorites', subtitle: 'Materials you saved for later.', count: '{n} saved',
    perUnit: 'per {unit}', available: 'Available', seller: 'Seller', viewDetails: 'View details', remove: 'Remove', addToCart: 'Add to cart',
    inCart: 'In cart', removedToast: '{name} removed from favorites.', cartToast: '{name} added to cart.', undo: 'Close',
    emptyTitle: 'No favorites yet', emptyDesc: 'Materials you save will appear here.', close: 'Close',
    detailsTitle: 'Material details', price: 'Price', category: 'Category', location: 'Location', cartCount: 'Cart: {n}',
  },
  ar: {
    title: 'المفضلة', subtitle: 'الخامات التي حفظتها لوقت لاحق.', count: '{n} محفوظ',
    perUnit: 'لكل {unit}', available: 'المتاح', seller: 'البائع', viewDetails: 'عرض التفاصيل', remove: 'إزالة', addToCart: 'أضف إلى السلة',
    inCart: 'في السلة', removedToast: 'تمت إزالة {name} من المفضلة.', cartToast: 'تمت إضافة {name} إلى السلة.', undo: 'إغلاق',
    emptyTitle: 'لا توجد مفضلات بعد', emptyDesc: 'ستظهر هنا الخامات التي تحفظها.', close: 'إغلاق',
    detailsTitle: 'تفاصيل الخامة', price: 'السعر', category: 'التصنيف', location: 'الموقع', cartCount: 'السلة: {n}',
  },
};
export const MOCK_FAVORITES = [
  { id: 'f1', name: { en: 'Copper wire scrap (bare bright)', ar: 'خردة أسلاك نحاس (لامع)' }, price: 310, unit: { en: 'KG', ar: 'كجم' }, qty: 2400, seller: 'Delta Metals Co.', category: { en: 'Non-ferrous metals', ar: 'معادن غير حديدية' }, location: { en: 'Alexandria', ar: 'الإسكندرية' }, tone: 0 },
  { id: 'f2', name: { en: 'HDPE plastic regrind', ar: 'بلاستيك HDPE مجروش' }, price: 21.5, unit: { en: 'KG', ar: 'كجم' }, qty: 8500, seller: 'Nile Recycling', category: { en: 'Plastics', ar: 'بلاستيك' }, location: { en: 'Giza', ar: 'الجيزة' }, tone: 1 },
  { id: 'f3', name: { en: 'Steel offcuts (mixed)', ar: 'قصاصات صلب (مشكلة)' }, price: 14, unit: { en: 'KG', ar: 'كجم' }, qty: 15000, seller: 'Suez Steel Works', category: { en: 'Ferrous metals', ar: 'معادن حديدية' }, location: { en: 'Suez', ar: 'السويس' }, tone: 2 },
  { id: 'f4', name: { en: 'Corrugated cardboard bales', ar: 'بالات كرتون مموج' }, price: 4.8, unit: { en: 'KG', ar: 'كجم' }, qty: 6200, seller: 'Green Paper Egypt', category: { en: 'Paper', ar: 'ورق' }, location: { en: 'Cairo', ar: 'القاهرة' }, tone: 3 },
  { id: 'f5', name: { en: 'Aluminium extrusion pieces', ar: 'قطع ألومنيوم مبثوق' }, price: 92, unit: { en: 'KG', ar: 'كجم' }, qty: 980, seller: 'Delta Metals Co.', category: { en: 'Non-ferrous metals', ar: 'معادن غير حديدية' }, location: { en: 'Alexandria', ar: 'الإسكندرية' }, tone: 0 },
  { id: 'f6', name: { en: 'Wooden pallets (used)', ar: 'طبليات خشب (مستعملة)' }, price: 85, unit: { en: 'piece', ar: 'قطعة' }, qty: 340, seller: 'Port Said Logistics', category: { en: 'Wood', ar: 'خشب' }, location: { en: 'Port Said', ar: 'بورسعيد' }, tone: 1 },
];
