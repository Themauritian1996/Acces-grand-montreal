const CATEGORIES = [
  { id: "soins", color: "#dc2626", icon: "🏥" },
  { id: "pharmacie", color: "#059669", icon: "💊" },
  { id: "avd", color: "#d97706", icon: "🛒" },
  { id: "services", color: "#7c3aed", icon: "🤝" },
  { id: "resto", color: "#ea580c", icon: "🍽️" },
  { id: "loisirs", color: "#db2777", icon: "🎭" },
  { id: "parcs", color: "#16a34a", icon: "🌳" },
  { id: "sports", color: "#0284c7", icon: "🏊" },
  { id: "transport", color: "#4f46e5", icon: "🚇" },
  { id: "hebergement", color: "#0f766e", icon: "📚" },
  { id: "education", color: "#2563eb", icon: "🎓" },
  { id: "toilettes", color: "#0891b2", icon: "🚻" }
];

const REGIONS = [
  { id: "montreal" },
  { id: "rive-sud" },
  { id: "rive-nord" },
  { id: "vaudreuil" }
];

const FEATURES = [
  { id: "step_free", icon: "♿" },
  { id: "ramp", icon: "📐" },
  { id: "auto_door", icon: "🚪" },
  { id: "toilet", icon: "🚻" },
  { id: "parking", icon: "🅿️" },
  { id: "elevator", icon: "🛗" },
  { id: "wide_aisles", icon: "↔️" },
  { id: "hoist_lift", icon: "🛟" },
  { id: "sensory_tactile", icon: "🔊" }
];

const I18N = {
  fr: {
    subtitle: "Montréal • Rive-Sud • Rive-Nord • Vaudreuil-Soulanges",
    theme_light: "Clair", theme_dark: "Sombre", theme_contrast: "Contraste",
    favorites: "Favoris", print_sheet: "Fiche patient", share: "Partager", suggest: "Suggérer",
    search_ph: "Lieu, adresse ou code postal (ex. H2X, J4Y, H7T)...",
    my_location: "Ma position", any_distance: "Toute distance", all_regions: "Tout le Grand Montréal",
    verified_only: "Vérifiés", categories_label: "Catégories", accessibility_label: "Critères d'accessibilité",
    reset: "Réinitialiser", recenter: "Recentrer", list_view: "Liste", map_view: "Carte",
    places_found: "lieux trouvés", verified_badge: "Vérifié", osm_badge: "OpenStreetMap",
    directions: "Itinéraire", website_lbl: "Site web", load_more: "Afficher plus de lieux",
    no_results: "Aucun lieu ne correspond à ces filtres. Essayez d'élargir le rayon ou de réinitialiser les critères.",
    suggest_title: "Suggérer un lieu accessible", place_name: "Nom de l'établissement *",
    category: "Catégorie", region: "Secteur", address: "Adresse complète *", phone: "Téléphone",
    website: "Site web", description: "Description utile pour les patients", save_local: "Ajouter à ma carte",
    cats: {
      soins: "Soins & Cliniques", pharmacie: "Pharmacies & Aides tech.", avd: "AVD & Épiceries",
      services: "Services & Organismes", resto: "Restaurants & Cafés", loisirs: "Culture & Loisirs",
      parcs: "Parcs & Plein air", sports: "Sports & Piscines", transport: "Transport & Accès",
      hebergement: "Hôtels & Bibliothèques", education: "Écoles, Cégeps & Universités", toilettes: "Toilettes publiques adaptées"
    },
    feats: {
      step_free: "Plain-pied", ramp: "Rampe d'accès", auto_door: "Porte auto.",
      toilet: "Toilette adaptée", parking: "Stat. réservé", elevator: "Ascenseur",
      wide_aisles: "Allées larges", hoist_lift: "Mise à l'eau / Lève-pers.", sensory_tactile: "Repères tactiles / Calme"
    },
    regions: {
      montreal: "Montréal", "rive-sud": "Rive-Sud", "rive-nord": "Rive-Nord / Laval", vaudreuil: "Vaudreuil-Soulanges / Ouest"
    },
    all_cities: "Toutes les villes",
    access_all: "Tous niveaux", access_full: "100 % sans marche", access_partial: "Accès partiel",
    badge_full: "100 % accessible", badge_partial: "Accès partiel",
    sort_verified: "Tri : Vérifiés", sort_distance: "Tri : Plus proches", sort_az: "Tri : A → Z",
    clear_search: "Effacer la recherche", street_view: "Street View (entrée)",
    copy_address: "Copier l'adresse", copied_toast: "📋 Adresse copiée !",
    share_place: "Partager ce lieu", link_copied_toast: "🔗 Lien direct copié !",
    hours_label: "Horaires", detail_close: "Fermer", details_btn: "Fiche complète",
    locate_address_btn: "📍 Localiser l'adresse", pick_on_map_btn: "🗺️ Placer sur la carte",
    pick_on_map_hint: "Touchez ou cliquez sur la carte pour placer l'épingle du lieu (Échap pour annuler)",
    print_note_placeholder: "Titre ou note personnalisée pour la fiche patient imprimée...",
    legend_title: "Légende", filters_btn: "Filtres", menu_btn: "Menu"
  },
  en: {
    subtitle: "Montreal • South Shore • North Shore • Vaudreuil-Soulanges",
    theme_light: "Light", theme_dark: "Dark", theme_contrast: "Contrast",
    favorites: "Favorites", print_sheet: "Patient Sheet", share: "Share", suggest: "Suggest",
    search_ph: "Place, address or postal code (e.g. H2X, J4Y, H7T)...",
    my_location: "My location", any_distance: "Any distance", all_regions: "All Greater Montreal",
    verified_only: "Verified", categories_label: "Categories", accessibility_label: "Accessibility Features",
    reset: "Reset", recenter: "Recenter", list_view: "List", map_view: "Map",
    places_found: "places found", verified_badge: "Verified", osm_badge: "OpenStreetMap",
    directions: "Directions", website_lbl: "Website", load_more: "Load more places",
    no_results: "No places match these filters. Try widening the radius or resetting filters.",
    suggest_title: "Suggest an accessible place", place_name: "Place name *",
    category: "Category", region: "Area", address: "Full address *", phone: "Phone",
    website: "Website", description: "Helpful details for patients", save_local: "Add to my map",
    cats: {
      soins: "Healthcare & Clinics", pharmacie: "Pharmacies & Mobility Aids", avd: "Groceries & Daily Living",
      services: "Services & Support", resto: "Restaurants & Cafés", loisirs: "Culture & Leisure",
      parcs: "Parks & Outdoors", sports: "Sports & Pools", transport: "Transit & Access",
      hebergement: "Hotels & Libraries", education: "Schools & Universities", toilettes: "Public Accessible Restrooms"
    },
    feats: {
      step_free: "Step-free", ramp: "Ramp", auto_door: "Auto door",
      toilet: "Adapted toilet", parking: "Reserved parking", elevator: "Elevator",
      wide_aisles: "Wide aisles", hoist_lift: "Pool lift / Hoist", sensory_tactile: "Tactile / Quiet"
    },
    regions: {
      montreal: "Montreal", "rive-sud": "South Shore", "rive-nord": "North Shore / Laval", vaudreuil: "Vaudreuil-Soulanges / West"
    },
    all_cities: "All cities",
    access_all: "All access levels", access_full: "100% step-free", access_partial: "Partial access",
    badge_full: "Fully accessible", badge_partial: "Partial access",
    sort_verified: "Sort: Verified", sort_distance: "Sort: Nearest", sort_az: "Sort: A → Z",
    clear_search: "Clear search", street_view: "Street View (entrance)",
    copy_address: "Copy address", copied_toast: "📋 Address copied!",
    share_place: "Share place", link_copied_toast: "🔗 Direct link copied!",
    hours_label: "Hours", detail_close: "Close", details_btn: "Full details",
    locate_address_btn: "📍 Locate address", pick_on_map_btn: "🗺️ Pick on map",
    pick_on_map_hint: "Tap or click on the map to place the pin (Esc to cancel)",
    print_note_placeholder: "Custom title or note for printed patient sheet...",
    legend_title: "Legend", filters_btn: "Filters", menu_btn: "Menu"
  },
  zh: {
    subtitle: "蒙特利尔 • 南岸 • 北岸 • 沃德勒伊-苏朗日",
    theme_light: "浅色", theme_dark: "深色", theme_contrast: "高对比",
    favorites: "收藏", print_sheet: "打印清单", share: "分享", suggest: "推荐地点",
    search_ph: "搜索地点、地址或邮编 (例如 H2X, J4Y)...",
    my_location: "我的位置", any_distance: "不限距离", all_regions: "大蒙特利尔全区",
    verified_only: "已核实", categories_label: "类别", accessibility_label: "无障碍设施",
    reset: "重置", recenter: "重置地图", list_view: "列表", map_view: "地图",
    places_found: "个地点", verified_badge: "已核实", osm_badge: "OpenStreetMap",
    directions: "导航", website_lbl: "网站", load_more: "加载更多",
    no_results: "没有找到符合条件的地点，请尝试放宽筛选。",
    suggest_title: "推荐无障碍地点", place_name: "地点名称 *", category: "类别", region: "区域",
    address: "完整地址 *", phone: "电话", website: "网站", description: "无障碍设施说明", save_local: "添加到地图",
    cats: {
      soins: "医疗与诊所", pharmacie: "药房与辅具", avd: "超市与日常",
      services: "社区服务", resto: "餐厅与咖啡", loisirs: "文化与休闲",
      parcs: "公园与户外", sports: "体育与泳池", transport: "无障碍交通", hebergement: "酒店与图书馆", education: "学校与大学", toilettes: "无障碍公厕"
    },
    feats: {
      step_free: "无台阶入口", ramp: "坡道", auto_door: "自动门", toilet: "无障碍洗手间",
      parking: "无障碍车位", elevator: "电梯", wide_aisles: "宽通道", hoist_lift: "移位机/入水椅", sensory_tactile: "盲道/安静区"
    },
    regions: {
      montreal: "蒙特利尔岛", "rive-sud": "南岸", "rive-nord": "北岸 / 拉瓦尔", vaudreuil: "沃德勒伊-苏朗日 / 西部"
    },
    all_cities: "所有城市",
    access_all: "所有无障碍级别", access_full: "100% 无台阶", access_partial: "部分无障碍",
    badge_full: "完全无障碍", badge_partial: "部分无障碍",
    sort_verified: "排序：已核实", sort_distance: "排序：距离最近", sort_az: "排序：A → Z",
    clear_search: "清除搜索", street_view: "街景（入口）",
    copy_address: "复制地址", copied_toast: "📋 地址已复制！",
    share_place: "分享此地点", link_copied_toast: "🔗 直达链接已复制！",
    hours_label: "开放时间", detail_close: "关闭", details_btn: "完整详情",
    locate_address_btn: "📍 定位地址", pick_on_map_btn: "🗺️ 在地图上标注",
    pick_on_map_hint: "点击或轻触地图以放置地点图钉（按 Esc 取消）",
    print_note_placeholder: "为打印的患者清单添加自定义标题或备注...",
    legend_title: "图例", filters_btn: "筛选", menu_btn: "菜单"
  },
  vi: {
    subtitle: "Montréal • Bờ Nam • Bờ Bắc • Vaudreuil-Soulanges",
    theme_light: "Sáng", theme_dark: "Tối", theme_contrast: "Tương phản",
    favorites: "Yêu thích", print_sheet: "In phiếu", share: "Chia sẻ", suggest: "Đề xuất",
    search_ph: "Tìm địa điểm, địa chỉ hoặc mã bưu điện (VD: H2X, J4Y)...",
    my_location: "Vị trí của tôi", any_distance: "Mọi khoảng cách", all_regions: "Toàn vùng Montréal",
    verified_only: "Đã xác minh", categories_label: "Danh mục", accessibility_label: "Tiêu chí tiếp cận",
    reset: "Đặt lại", recenter: "Căn giữa", list_view: "Danh sách", map_view: "Bản đồ",
    places_found: "địa điểm", verified_badge: "Đã xác minh", osm_badge: "OpenStreetMap",
    directions: "Chỉ đường", website_lbl: "Trang web", load_more: "Xem thêm",
    no_results: "Không tìm thấy địa điểm phù hợp.",
    suggest_title: "Đề xuất địa điểm tiếp cận", place_name: "Tên địa điểm *", category: "Danh mục",
    region: "Khu vực", address: "Địa chỉ *", phone: "Điện thoại", website: "Trang web", description: "Mô tả", save_local: "Thêm",
    cats: {
      soins: "Y tế & Phòng khám", pharmacie: "Nhà thuốc & Dụng cụ", avd: "Siêu thị & Mua sắm",
      services: "Dịch vụ & Hỗ trợ", resto: "Nhà hàng & Cà phê", loisirs: "Văn hóa & Giải trí",
      parcs: "Công viên", sports: "Thể thao & Hồ bơi", transport: "Giao thông", hebergement: "Khách sạn & Thư viện", education: "Trường học & Đại học", toilettes: "Nhà vệ sinh công cộng"
    },
    feats: {
      step_free: "Lối vào phẳng", ramp: "Đường dốc", auto_door: "Cửa tự động", toilet: "Nhà vệ sinh riêng",
      parking: "Đỗ xe ưu tiên", elevator: "Thang máy", wide_aisles: "Lối đi rộng", hoist_lift: "Thiết bị nâng", sensory_tactile: "Chỉ dẫn xúc giác"
    },
    regions: {
      montreal: "Montréal", "rive-sud": "Bờ Nam", "rive-nord": "Bờ Bắc / Laval", vaudreuil: "Vaudreuil-Soulanges / Phía Tây"
    },
    all_cities: "Tất cả thành phố",
    access_all: "Mọi mức tiếp cận", access_full: "100% không bậc thềm", access_partial: "Tiếp cận một phần",
    badge_full: "Tiếp cận hoàn toàn", badge_partial: "Tiếp cận một phần",
    sort_verified: "Sắp xếp: Đã xác minh", sort_distance: "Sắp xếp: Gần nhất", sort_az: "Sắp xếp: A → Z",
    clear_search: "Xóa tìm kiếm", street_view: "Street View (lối vào)",
    copy_address: "Sao chép địa chỉ", copied_toast: "📋 Đã sao chép địa chỉ!",
    share_place: "Chia sẻ địa điểm", link_copied_toast: "🔗 Đã sao chép liên kết!",
    hours_label: "Giờ mở cửa", detail_close: "Đóng", details_btn: "Chi tiết đầy đủ",
    locate_address_btn: "📍 Định vị địa chỉ", pick_on_map_btn: "🗺️ Chọn trên bản đồ",
    pick_on_map_hint: "Chạm hoặc nhấp vào bản đồ để đặt ghim địa điểm (Esc để hủy)",
    print_note_placeholder: "Tiêu đề hoặc ghi chú tùy chỉnh cho phiếu in bệnh nhân...",
    legend_title: "Chú giải", filters_btn: "Bộ lọc", menu_btn: "Menu"
  },
  ar: {
    subtitle: "مونتريال • الضفة الجنوبية • الضفة الشمالية • فودروي-سولانج",
    theme_light: "فاتح", theme_dark: "داكن", theme_contrast: "تباين عالٍ",
    favorites: "المفضلة", print_sheet: "طباعة للمريض", share: "مشاركة", suggest: "اقتراح مكان",
    search_ph: "ابحث عن مكان أو عنوان أو رمز بريدي (H2X, J4Y)...",
    my_location: "موقعي", any_distance: "أي مسافة", all_regions: "مونتريال الكبرى",
    verified_only: "موثّق", categories_label: "الفئات", accessibility_label: "معايير إمكانية الوصول",
    reset: "إعادة ضبط", recenter: "توسيط", list_view: "القائمة", map_view: "الخريطة",
    places_found: "مكان", verified_badge: "موثّق", osm_badge: "OpenStreetMap",
    directions: "الاتجاهات", website_lbl: "الموقع", load_more: "عرض المزيد",
    no_results: "لا توجد أماكن مطابقة لهذه الفلاتر.",
    suggest_title: "اقتراح مكان مهيأ", place_name: "اسم المكان *", category: "الفئة",
    region: "المنطقة", address: "العنوان *", phone: "الهاتف", website: "الموقع", description: "وصف مفيد للمرضى", save_local: "إضافة",
    cats: {
      soins: "الرعاية والعيادات", pharmacie: "الصيدليات والأدوات", avd: "البقالة والمتاجر",
      services: "الخدمات والمنظمات", resto: "المطاعم والمقاهي", loisirs: "الثقافة والترفيه",
      parcs: "الحدائق", sports: "الرياضة والمسابح", transport: "النقل المهيأ", hebergement: "الفنادق والمكتبات", education: "المدارس والجامعات", toilettes: "دورات مياه عامة مهيأة"
    },
    feats: {
      step_free: "مدخل بدون درج", ramp: "منحدر", auto_door: "باب آلي", toilet: "دورة مياه مهيأة",
      parking: "موقف مخصص", elevator: "مصعد", wide_aisles: "ممرات واسعة", hoist_lift: "رافعة / مسبح مهيأ", sensory_tactile: "إشارات لمسية / هادئ"
    },
    regions: {
      montreal: "مونتريال", "rive-sud": "الضفة الجنوبية", "rive-nord": "الضفة الشمالية / لافال", vaudreuil: "فودروي-سولانج / الغرب"
    },
    all_cities: "جميع المدن",
    access_all: "جميع مستويات الوصول", access_full: "100% بدون درج", access_partial: "وصول جزئي",
    badge_full: "مهيأ بالكامل", badge_partial: "وصول جزئي",
    sort_verified: "الترتيب: الموثّقة", sort_distance: "الترتيب: الأقرب", sort_az: "الترتيب: أ ← ي",
    clear_search: "مسح البحث", street_view: "عرض الشارع (المدخل)",
    copy_address: "نسخ العنوان", copied_toast: "📋 تم نسخ العنوان!",
    share_place: "مشاركة هذا المكان", link_copied_toast: "🔗 تم نسخ الرابط المباشر!",
    hours_label: "ساعات العمل", detail_close: "إغلاق", details_btn: "التفاصيل الكاملة",
    locate_address_btn: "📍 تحديد موقع العنوان", pick_on_map_btn: "🗺️ تحديد على الخريطة",
    pick_on_map_hint: "انقر أو المس الخريطة لوضع دبوس المكان (Esc للإلغاء)",
    print_note_placeholder: "عنوان أو ملاحظة مخصصة لورقة المريض المطبوعة...",
    legend_title: "دليل الخريطة", filters_btn: "تصفية", menu_btn: "القائمة"
  },
  es: {
    subtitle: "Montreal • Rive-Sud • Rive-Nord • Vaudreuil-Soulanges",
    theme_light: "Claro", theme_dark: "Oscuro", theme_contrast: "Contraste",
    favorites: "Favoritos", print_sheet: "Ficha paciente", share: "Compartir", suggest: "Sugerir",
    search_ph: "Lugar, dirección o código postal (ej. H2X, J4Y)...",
    my_location: "Mi ubicación", any_distance: "Cualquier distancia", all_regions: "Gran Montreal",
    verified_only: "Verificados", categories_label: "Categorías", accessibility_label: "Criterios de accesibilidad",
    reset: "Restablecer", recenter: "Centrar", list_view: "Lista", map_view: "Mapa",
    places_found: "lugares", verified_badge: "Verificado", osm_badge: "OpenStreetMap",
    directions: "Cómo llegar", website_lbl: "Sitio web", load_more: "Mostrar más",
    no_results: "No se encontraron lugares con estos filtros.",
    suggest_title: "Sugerir un lugar accesible", place_name: "Nombre *", category: "Categoría",
    region: "Región", address: "Dirección *", phone: "Teléfono", website: "Sitio web", description: "Descripción", save_local: "Agregar",
    cats: {
      soins: "Salud y Clínicas", pharmacie: "Farmacias y Ayudas", avd: "Supermercados",
      services: "Servicios", resto: "Restaurantes", loisirs: "Cultura y Ocio",
      parcs: "Parques", sports: "Deportes y Piscinas", transport: "Transporte", hebergement: "Hoteles y Bibliotecas", education: "Escuelas y Universidades", toilettes: "Baños públicos adaptados"
    },
    feats: {
      step_free: "Sin escalones", ramp: "Rampa", auto_door: "Puerta auto.", toilet: "Baño adaptado",
      parking: "Estac. reservado", elevator: "Ascensor", wide_aisles: "Pasillos anchos", hoist_lift: "Grúa / Acceso piscina", sensory_tactile: "Táctil / Tranquilo"
    },
    regions: {
      montreal: "Montreal", "rive-sud": "Rive-Sud", "rive-nord": "Rive-Nord / Laval", vaudreuil: "Vaudreuil-Soulanges / Oeste"
    },
    all_cities: "Todas las ciudades",
    access_all: "Todos los niveles", access_full: "100 % sin escalones", access_partial: "Acceso parcial",
    badge_full: "100 % accesible", badge_partial: "Acceso parcial",
    sort_verified: "Orden: Verificados", sort_distance: "Orden: Más cercanos", sort_az: "Orden: A → Z",
    clear_search: "Borrar búsqueda", street_view: "Street View (entrada)",
    copy_address: "Copiar dirección", copied_toast: "📋 ¡Dirección copiada!",
    share_place: "Compartir lugar", link_copied_toast: "🔗 ¡Enlace directo copiado!",
    hours_label: "Horarios", detail_close: "Cerrar", details_btn: "Ficha completa",
    locate_address_btn: "📍 Ubicar dirección", pick_on_map_btn: "🗺️ Marcar en el mapa",
    pick_on_map_hint: "Toque o haga clic en el mapa para colocar el pin (Esc para cancelar)",
    print_note_placeholder: "Título o nota personalizada para la ficha impresa del paciente...",
    legend_title: "Leyenda", filters_btn: "Filtros", menu_btn: "Menú"
  },
  ht: {
    subtitle: "Monreyal • Rive-Sud • Rive-Nord • Vaudreuil-Soulanges",
    theme_light: "Klè", theme_dark: "Fènwa", theme_contrast: "Kontras",
    favorites: "Favori", print_sheet: "Enprime fich", share: "Pataje", suggest: "Sijere",
    search_ph: "Chèche yon kote, adrès oswa kòd postal (H2X, J4Y)...",
    my_location: "Pozisyon mwen", any_distance: "Tout distans", all_regions: "Gran Monreyal",
    verified_only: "Verifye", categories_label: "Kategori", accessibility_label: "Aksesibilite",
    reset: "Reyinisyalize", recenter: "Santre", list_view: "Lis", map_view: "Kat",
    places_found: "kote", verified_badge: "Verifye", osm_badge: "OpenStreetMap",
    directions: "Wout", website_lbl: "Sit wèb", load_more: "Wè plis",
    no_results: "Pa gen kote ki koresponn ak filtè sa yo.",
    suggest_title: "Sijere yon kote aksesib", place_name: "Non kote a *", category: "Kategori",
    region: "Rejyon", address: "Adrès *", phone: "Telefòn", website: "Sit wèb", description: "Deskripsyon", save_local: "Ajoute",
    cats: {
      soins: "Swen & Klinik", pharmacie: "Famasi & Ekipman", avd: "Makèt & Episri",
      services: "Sèvis & Òganis", resto: "Restoran & Kafe", loisirs: "Kilti & Lwazi",
      parcs: "Pak & Deyò", sports: "Espò & Pisin", transport: "Transpò", hebergement: "Otèl & Bibliyotèk", education: "Lekòl & Inivèsite", toilettes: "Twalèt piblik adapte"
    },
    feats: {
      step_free: "San mach", ramp: "Ranp", auto_door: "Pòt otomatik", toilet: "Twalèt adapte",
      parking: "Pakin rezève", elevator: "Asansè", wide_aisles: "Koulwa laj", hoist_lift: "Aparèy leve", sensory_tactile: "Siy taktil / Kalm"
    },
    regions: {
      montreal: "Monreyal", "rive-sud": "Rive-Sud", "rive-nord": "Rive-Nord / Laval", vaudreuil: "Vaudreuil-Soulanges / Lwès"
    },
    all_cities: "Tout vil yo",
    access_all: "Tout nivo aksè", access_full: "100% san mach", access_partial: "Aksè pasyèl",
    badge_full: "100% aksesib", badge_partial: "Aksè pasyèl",
    sort_verified: "Triye: Verifye", sort_distance: "Triye: Pi pre", sort_az: "Triye: A → Z",
    clear_search: "Efase rechèch la", street_view: "Street View (antre a)",
    copy_address: "Kopye adrès la", copied_toast: "📋 Adrès la kopye!",
    share_place: "Pataje kote sa a", link_copied_toast: "🔗 Lyen dirèk la kopye!",
    hours_label: "Orè", detail_close: "Fèmen", details_btn: "Fich konplè",
    locate_address_btn: "📍 Jwenn adrès la", pick_on_map_btn: "🗺️ Mete sou kat la",
    pick_on_map_hint: "Tape oswa klike sou kat la pou mete zepeng lan (Esc pou anile)",
    print_note_placeholder: "Tit oswa nòt pèsonalize pou fich pasyan an...",
    legend_title: "Lejann", filters_btn: "Filtè", menu_btn: "Meni"
  }
};

// Dictionnaire instantané des préfixes postaux du Grand Montréal (FSA)
const POSTAL_FSA = {
  H1A:[45.654,-73.505], H1B:[45.632,-73.506], H1C:[45.662,-73.553], H1E:[45.635,-73.588],
  H1G:[45.603,-73.633], H1H:[45.595,-73.643], H1J:[45.611,-73.558], H1K:[45.602,-73.541],
  H1L:[45.593,-73.523], H1M:[45.588,-73.556], H1N:[45.573,-73.539], H1P:[45.591,-73.586],
  H1R:[45.591,-73.605], H1S:[45.582,-73.591], H1T:[45.573,-73.568], H1V:[45.556,-73.541],
  H1W:[45.545,-73.548], H1X:[45.557,-73.575], H1Y:[45.550,-73.585], H1Z:[45.568,-73.606],
  H2A:[45.563,-73.611], H2B:[45.576,-73.654], H2C:[45.564,-73.658], H2E:[45.552,-73.611],
  H2G:[45.545,-73.595], H2H:[45.535,-73.573], H2J:[45.527,-73.580], H2K:[45.528,-73.556],
  H2L:[45.518,-73.561], H2M:[45.556,-73.642], H2N:[45.541,-73.647], H2P:[45.544,-73.627],
  H2R:[45.540,-73.612], H2S:[45.535,-73.602], H2T:[45.525,-73.595], H2V:[45.518,-73.609],
  H2W:[45.516,-73.578], H2X:[45.510,-73.567], H2Y:[45.505,-73.554], H2Z:[45.505,-73.562],
  H3A:[45.503,-73.573], H3B:[45.500,-73.569], H3C:[45.493,-73.560], H3E:[45.462,-73.546],
  H3G:[45.498,-73.580], H3H:[45.491,-73.584], H3J:[45.487,-73.576], H3K:[45.480,-73.564],
  H3L:[45.551,-73.671], H3M:[45.536,-73.694], H3N:[45.529,-73.625], H3P:[45.516,-73.644],
  H3R:[45.512,-73.654], H3S:[45.503,-73.628], H3T:[45.499,-73.619], H3V:[45.495,-73.615],
  H3W:[45.491,-73.635], H3X:[45.481,-73.638], H3Y:[45.486,-73.600], H3Z:[45.486,-73.590],
  H4A:[45.472,-73.618], H4B:[45.461,-73.638], H4C:[45.475,-73.587], H4E:[45.456,-73.596],
  H4G:[45.463,-73.569], H4H:[45.452,-73.577], H4J:[45.531,-73.713], H4K:[45.524,-73.732],
  H4L:[45.515,-73.681], H4M:[45.518,-73.672], H4N:[45.528,-73.671], H4P:[45.496,-73.658],
  H4R:[45.508,-73.707], H4S:[45.491,-73.732], H4T:[45.487,-73.693], H4V:[45.463,-73.648],
  H4W:[45.469,-73.666], H4X:[45.452,-73.648], H4Y:[45.457,-73.750],
  H7A:[45.667,-73.597], H7B:[45.649,-73.637], H7C:[45.622,-73.646], H7E:[45.603,-73.664],
  H7G:[45.575,-73.692], H7H:[45.624,-73.748], H7J:[45.629,-73.729], H7K:[45.611,-73.732],
  H7L:[45.614,-73.788], H7M:[45.592,-73.713], H7N:[45.560,-73.713], H7P:[45.573,-73.796],
  H7R:[45.545,-73.845], H7S:[45.564,-73.746], H7T:[45.566,-73.753], H7V:[45.552,-73.744],
  H7W:[45.536,-73.754], H7X:[45.528,-73.816], H7Y:[45.523,-73.857],
  H8N:[45.437,-73.621], H8P:[45.423,-73.606], H8R:[45.432,-73.646], H8S:[45.439,-73.677],
  H8T:[45.448,-73.704], H8Y:[45.505,-73.816], H8Z:[45.495,-73.854],
  H9A:[45.485,-73.829], H9B:[45.485,-73.802], H9C:[45.491,-73.893], H9E:[45.485,-73.928],
  H9G:[45.475,-73.835], H9H:[45.468,-73.867], H9J:[45.454,-73.869], H9K:[45.458,-73.908],
  H9P:[45.458,-73.764], H9R:[45.458,-73.821], H9S:[45.446,-73.760], H9W:[45.431,-73.873],
  H9X:[45.415,-73.938],
  J0P:[45.455,-74.150],
  J3B:[45.308,-73.258], J3E:[45.588,-73.341], J3G:[45.567,-73.208], J3H:[45.558,-73.195],
  J3L:[45.444,-73.296], J3N:[45.531,-73.285], J3P:[46.038,-73.115], J3R:[46.038,-73.115],
  J3V:[45.526,-73.345], J3X:[45.683,-73.437],
  J3Y:[45.492,-73.418], J3Z:[45.469,-73.401],
  J4B:[45.595,-73.449], J4G:[45.545,-73.485], J4H:[45.533,-73.495], J4J:[45.522,-73.485],
  J4K:[45.524,-73.509], J4L:[45.515,-73.475], J4M:[45.540,-73.460], J4N:[45.557,-73.465],
  J4P:[45.502,-73.511], J4R:[45.491,-73.509], J4S:[45.482,-73.515], J4T:[45.495,-73.475],
  J4V:[45.493,-73.485], J4W:[45.468,-73.468], J4X:[45.450,-73.480], J4Y:[45.444,-73.445],
  J4Z:[45.475,-73.458],
  J5A:[45.374,-73.568], J5B:[45.374,-73.548], J5C:[45.402,-73.575], J5R:[45.415,-73.485],
  J5W:[45.828,-73.425], J5Y:[45.742,-73.450], J5Z:[45.742,-73.450],
  J6A:[45.736,-73.468], J6E:[46.023,-73.440], J6J:[45.367,-73.748], J6K:[45.357,-73.719],
  J6N:[45.314,-73.875], J6R:[45.332,-73.745], J6S:[45.255,-74.130], J6T:[45.255,-74.130],
  J6V:[45.716,-73.505], J6W:[45.702,-73.635], J6X:[45.688,-73.638],
  J6Y:[45.712,-73.666], J6Z:[45.664,-73.760],
  J7A:[45.637,-73.796], J7B:[45.668,-73.781], J7C:[45.676,-73.882], J7E:[45.641,-73.841],
  J7G:[45.614,-73.838], J7H:[45.626,-73.845], J7K:[45.747,-73.606], J7L:[45.747,-73.758],
  J7M:[45.764,-73.610], J7N:[45.662,-73.922], J7P:[45.541,-73.918], J7R:[45.565,-73.900],
  J7T:[45.402,-74.135], J7V:[45.402,-74.035], J7W:[45.378,-73.972], J7X:[45.388,-74.018], J7Y:[45.779,-73.998], J7Z:[45.775,-74.005]
};

