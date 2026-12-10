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
    subtitle: "Montréal • Rive-Sud • Rive-Nord",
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
    }
  },
  en: {
    subtitle: "Montreal • South Shore • North Shore",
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
    }
  },
  zh: {
    subtitle: "蒙特利尔 • 南岸 • 北岸",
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
    }
  },
  vi: {
    subtitle: "Montréal • Bờ Nam • Bờ Bắc",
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
    }
  },
  ar: {
    subtitle: "مونتريال • الضفة الجنوبية • الضفة الشمالية",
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
    }
  },
  es: {
    subtitle: "Montreal • Rive-Sud • Rive-Nord",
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
    }
  },
  ht: {
    subtitle: "Monreyal • Rive-Sud • Rive-Nord",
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
    }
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
  J3B:[45.308,-73.258], J3E:[45.588,-73.341], J3G:[45.567,-73.208], J3H:[45.558,-73.195],
  J3L:[45.444,-73.296], J3N:[45.531,-73.285], J3V:[45.526,-73.345], J3X:[45.683,-73.437],
  J3Y:[45.492,-73.418], J3Z:[45.469,-73.401],
  J4B:[45.595,-73.449], J4G:[45.545,-73.485], J4H:[45.533,-73.495], J4J:[45.522,-73.485],
  J4K:[45.524,-73.509], J4L:[45.515,-73.475], J4M:[45.540,-73.460], J4N:[45.557,-73.465],
  J4P:[45.502,-73.511], J4R:[45.491,-73.509], J4S:[45.482,-73.515], J4T:[45.495,-73.475],
  J4V:[45.493,-73.485], J4W:[45.468,-73.468], J4X:[45.450,-73.480], J4Y:[45.444,-73.445],
  J4Z:[45.475,-73.458],
  J5A:[45.374,-73.568], J5B:[45.374,-73.548], J5C:[45.402,-73.575], J5R:[45.415,-73.485],
  J6A:[45.736,-73.468], J6E:[45.774,-73.440], J6J:[45.367,-73.748], J6K:[45.357,-73.719],
  J6R:[45.332,-73.745], J6V:[45.716,-73.505], J6W:[45.702,-73.635], J6X:[45.688,-73.638],
  J6Y:[45.712,-73.666], J6Z:[45.664,-73.760],
  J7A:[45.637,-73.796], J7B:[45.668,-73.781], J7C:[45.676,-73.882], J7E:[45.641,-73.841],
  J7G:[45.614,-73.838], J7H:[45.626,-73.845], J7K:[45.747,-73.606], J7L:[45.747,-73.758],
  J7M:[45.764,-73.610], J7N:[45.662,-73.922], J7P:[45.541,-73.918], J7R:[45.565,-73.900],
  J7V:[45.402,-74.035], J7W:[45.378,-73.972], J7X:[45.388,-74.018], J7Y:[45.779,-73.998], J7Z:[45.775,-74.005]
};

