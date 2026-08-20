/**
 * Static content for the seed script, kept separate so the seeding logic
 * stays readable.
 *
 * Names, businesses and listings here are invented placeholders for
 * development. Replace them with the real community list before launch —
 * `scripts/import-members.ts` is the path for that.
 */

export const CHAPTERS = [
  { slug: "chennai", name: "Chennai", city: "Chennai", state: "Tamil Nadu" },
  { slug: "coimbatore", name: "Coimbatore", city: "Coimbatore", state: "Tamil Nadu" },
  { slug: "madurai", name: "Madurai", city: "Madurai", state: "Tamil Nadu" },
  { slug: "trichy", name: "Tiruchirappalli", city: "Tiruchirappalli", state: "Tamil Nadu" },
  { slug: "salem", name: "Salem", city: "Salem", state: "Tamil Nadu" },
  { slug: "bengaluru", name: "Bengaluru", city: "Bengaluru", state: "Karnataka" },
  { slug: "hyderabad", name: "Hyderabad", city: "Hyderabad", state: "Telangana" },
  { slug: "overseas", name: "Overseas", city: "Overseas", state: null },
] as const;

export const MARKETPLACE_CATEGORIES = [
  { slug: "textiles", name: "Clothing & Textiles" },
  { slug: "jewellery", name: "Jewellery" },
  { slug: "electronics", name: "Electronics" },
  { slug: "furniture", name: "Furniture" },
  { slug: "vehicles", name: "Vehicles" },
  { slug: "home-kitchen", name: "Home & Kitchen" },
  { slug: "books", name: "Books & Study" },
  { slug: "property", name: "Property" },
  { slug: "services", name: "Services" },
  { slug: "wedding", name: "Wedding & Events" },
] as const;

export const BUSINESS_CATEGORIES = [
  { slug: "biz-textiles", name: "Textiles & Sarees" },
  { slug: "biz-jewellery", name: "Jewellery" },
  { slug: "biz-catering", name: "Catering" },
  { slug: "biz-photography", name: "Photography" },
  { slug: "biz-construction", name: "Construction" },
  { slug: "biz-education", name: "Education & Tuition" },
  { slug: "biz-healthcare", name: "Healthcare" },
  { slug: "biz-travel", name: "Travel & Transport" },
  { slug: "biz-finance", name: "Accounting & Finance" },
  { slug: "biz-itservices", name: "IT & Software" },
] as const;

export const SUB_COMMUNITIES = [
  "Vellalar",
  "Mudaliar",
  "Chettiar",
  "Iyer",
  "Iyengar",
  "Nadar",
] as const;

export const NATIVE_PLACES = [
  "Kumbakonam",
  "Thanjavur",
  "Karaikudi",
  "Sivagangai",
  "Kanchipuram",
  "Erode",
  "Tirunelveli",
  "Chidambaram",
] as const;

export const BIRTH_STARS = [
  "Ashwini",
  "Bharani",
  "Krithika",
  "Rohini",
  "Mrigashira",
  "Thiruvathirai",
  "Punarpoosam",
  "Pooram",
  "Uthiram",
  "Hastham",
  "Chithirai",
  "Swathi",
  "Visakam",
  "Anusham",
  "Kettai",
  "Moolam",
  "Pooradam",
  "Thiruvonam",
  "Avittam",
  "Revathi",
] as const;

export const RASHIS = [
  "Mesham",
  "Rishabam",
  "Mithunam",
  "Kadagam",
  "Simmam",
  "Kanni",
  "Thulam",
  "Viruchigam",
  "Dhanusu",
  "Magaram",
  "Kumbam",
  "Meenam",
] as const;

export const MALE_NAMES = [
  "Arun Kumar",
  "Karthik Raja",
  "Vignesh Subramanian",
  "Hari Prasad",
  "Senthil Nathan",
  "Ramesh Balaji",
  "Dinesh Kannan",
  "Sathish Kumar",
  "Praveen Anand",
  "Manoj Krishnan",
  "Gopal Iyer",
  "Ashwin Ravi",
  "Naveen Chandran",
  "Bala Murugan",
  "Suresh Venkat",
  "Aravind Shankar",
  "Rajesh Pillai",
  "Muthu Selvam",
  "Kishore Varman",
  "Prem Anand",
] as const;

export const FEMALE_NAMES = [
  "Divya Lakshmi",
  "Meenakshi Sundari",
  "Priya Darshini",
  "Kavitha Rani",
  "Anitha Devi",
  "Shruthi Narayanan",
  "Janani Krishnan",
  "Deepa Shree",
  "Revathi Bala",
  "Nithya Kalyani",
  "Swathi Ramesh",
  "Aishwarya Mohan",
  "Lavanya Sekar",
  "Gayathri Venkat",
  "Sowmya Raghavan",
  "Bhavani Selvi",
  "Keerthana Iyer",
  "Vaishnavi Rao",
  "Abirami Natarajan",
  "Harini Suresh",
] as const;

export const PROFESSIONS = [
  { title: "Software Engineer", employer: "Zoho", education: "B.E. Computer Science" },
  { title: "Chartered Accountant", employer: "Own practice", education: "CA, B.Com" },
  { title: "Doctor (MBBS)", employer: "Apollo Hospitals", education: "MBBS, MD" },
  { title: "Bank Manager", employer: "Indian Bank", education: "MBA Finance" },
  { title: "School Teacher", employer: "Vidya Mandir", education: "M.A., B.Ed" },
  { title: "Civil Engineer", employer: "L&T Construction", education: "B.E. Civil" },
  { title: "Textile Business", employer: "Family business", education: "B.Com" },
  { title: "Data Analyst", employer: "TCS", education: "M.Sc Statistics" },
  { title: "Architect", employer: "Independent", education: "B.Arch" },
  { title: "Pharmacist", employer: "MedPlus", education: "B.Pharm" },
  { title: "Advocate", employer: "Madras High Court", education: "B.A. LL.B" },
  { title: "Product Designer", employer: "Freshworks", education: "B.Des" },
] as const;

export const LISTINGS = [
  { title: "Kanchipuram silk saree, unworn", category: "textiles", price: 1850000, trade: "SELL", note: "Bought for a wedding that got postponed. Traditional temple border, deep maroon with gold zari. Still in the shop box." },
  { title: "Antique brass kuthuvilakku pair", category: "home-kitchen", price: 450000, trade: "SELL", note: "Two feet tall, solid brass, belonged to my grandmother. Polished and ready for the pooja room." },
  { title: "Honda Activa 6G, 2022, single owner", category: "vehicles", price: 6800000, trade: "SELL", note: "18,000 km, always serviced at the authorised centre. Insurance valid till next March." },
  { title: "Teakwood dining table, seats six", category: "furniture", price: 2200000, trade: "SELL", note: "Solid teak, made by a carpenter in Karaikudi. Moving to a smaller flat, so it has to go." },
  { title: "MacBook Air M2, 16GB", category: "electronics", price: 7500000, trade: "SELL", note: "Two years old, battery health 91%. Comes with the original charger and a sleeve." },
  { title: "Gold-plated temple jewellery set", category: "jewellery", price: 1250000, trade: "SELL", note: "Bharatanatyam arangetram set — necklace, jimikki, waist belt, headpiece. Worn once." },
  { title: "Home tuition — Maths, classes 8 to 12", category: "services", price: null, trade: "SERVICE", note: "State board and CBSE. Fifteen years teaching experience. Chennai south only, or online." },
  { title: "Wedding photography, full day", category: "wedding", price: null, trade: "SERVICE", note: "Two photographers, one videographer, edited album in six weeks. Community rate, ask me." },
  { title: "NEET study material, full set", category: "books", price: 350000, trade: "SELL", note: "Complete Allen module set plus previous years. My daughter cleared last year — passing it on." },
  { title: "2BHK flat for rent, Adambakkam", category: "property", price: 2200000, trade: "SELL", note: "First floor, covered car park, walking distance to the temple. Vegetarian family preferred." },
  { title: "Godrej almirah, three door", category: "furniture", price: 850000, trade: "SELL", note: "Good condition, one small dent on the side. Locker inside works fine." },
  { title: "Sewing machine — Usha, barely used", category: "home-kitchen", price: 550000, trade: "TRADE", note: "Would trade for a good pressure cooker set or a mixer grinder." },
  { title: "Silver pooja plate set", category: "jewellery", price: 950000, trade: "SELL", note: "92.5 silver, hallmarked. Thali, kumkum holder and small lamp." },
  { title: "Cotton sarees, lot of six", category: "textiles", price: 480000, trade: "SELL", note: "Handloom from Erode, all unworn. Selling as a lot only." },
  { title: "iPhone 13, 128GB, boxed", category: "electronics", price: 3400000, trade: "SELL", note: "Bought in Singapore, works fine on Indian networks. Minor scuff on the corner." },
  { title: "Catering for 100 — full meals", category: "wedding", price: null, trade: "SERVICE", note: "Traditional vegetarian sadhya on banana leaf. Chennai and surrounding districts." },
  { title: "Study table with bookshelf", category: "furniture", price: 320000, trade: "SELL", note: "Engineered wood, assembled. My son has finished college so it is free." },
  { title: "Bharatanatyam classes, beginners", category: "services", price: null, trade: "SERVICE", note: "Saturday mornings in Mylapore. Small batches, ages six and up." },
  { title: "Mixie and grinder, Preethi", category: "home-kitchen", price: 420000, trade: "SELL", note: "Both working. Upgraded to a wet grinder so these are surplus." },
  { title: "Royal Enfield Classic 350, 2019", category: "vehicles", price: 11500000, trade: "SELL", note: "Well maintained, new tyres last year. Papers clean, single owner." },
  { title: "Tanjore painting, Lakshmi", category: "home-kitchen", price: 1800000, trade: "SELL", note: "Genuine gold foil work, 18x24 inches, framed. Commissioned in Thanjavur." },
  { title: "Accounting and GST filing", category: "services", price: null, trade: "SERVICE", note: "Small business returns, GST, TDS. Community members get a reduced rate." },
  { title: "Kids cycle, age 6 to 9", category: "vehicles", price: 280000, trade: "TRADE", note: "Happy to trade for anything useful — books, a football, kitchen things." },
  { title: "Pattu pavadai, age 4 to 6", category: "textiles", price: 220000, trade: "SELL", note: "Two sets, worn once each for Golu. Green and orange." },
] as const;

export const BUSINESSES = [
  { name: "Sri Meenakshi Silks", category: "biz-textiles", chapter: "madurai", description: "Three generations of handloom silk sarees. Kanchipuram, Arani and Coimbatore weaves, direct from the weavers.", phone: "+914522345678", website: "https://example.com/meenakshi-silks" },
  { name: "Kumaran Jewellers", category: "biz-jewellery", chapter: "chennai", description: "BIS hallmarked gold and 92.5 silver. Custom temple jewellery for weddings and arangetrams.", phone: "+914428765432", website: null },
  { name: "Annapoorna Catering", category: "biz-catering", chapter: "coimbatore", description: "Traditional vegetarian catering for weddings, seemantham and grahapravesam. 50 to 2000 plates.", phone: "+914224567890", website: null },
  { name: "Frames by Karthik", category: "biz-photography", chapter: "chennai", description: "Wedding and event photography with a documentary eye. Candid, not posed.", phone: "+919841234567", website: "https://example.com/framesbykarthik" },
  { name: "Vetri Constructions", category: "biz-construction", chapter: "trichy", description: "Residential construction and renovation. Vaastu-compliant plans, honest estimates, no surprises.", phone: "+914312345678", website: null },
  { name: "Gurukulam Tuition Centre", category: "biz-education", chapter: "chennai", description: "Classes 6 to 12, all boards. Small batches, weekly parent updates.", phone: "+919840001122", website: null },
  { name: "Sakthi Pharmacy", category: "biz-healthcare", chapter: "salem", description: "Full-range pharmacy with home delivery within Salem city. Open till 10pm.", phone: "+914272345678", website: null },
  { name: "Aadhi Travels", category: "biz-travel", chapter: "madurai", description: "Temple tours, airport transfers and outstation cabs. Tempo travellers for family functions.", phone: "+919442233445", website: null },
  { name: "Raghavan & Associates", category: "biz-finance", chapter: "chennai", description: "Chartered accountants. Income tax, GST, company incorporation and audit.", phone: "+914424456677", website: "https://example.com/raghavan-ca" },
  { name: "Vaigai Software Labs", category: "biz-itservices", chapter: "bengaluru", description: "Websites, billing software and mobile apps for small businesses. Fixed-price projects.", phone: "+919886554433", website: "https://example.com/vaigai" },
  { name: "Lakshmi Stores", category: "biz-textiles", chapter: "coimbatore", description: "Cotton sarees, dhotis and home linen from Erode handlooms. Wholesale and retail.", phone: "+914226677889", website: null },
  { name: "Ganapathy Flower Mandapam", category: "biz-catering", chapter: "chennai", description: "Wedding decoration and flower arrangements. Traditional and contemporary mandapam setups.", phone: "+919094455667", website: null },
] as const;

export const EVENTS = [
  { title: "Community Deepavali Get-together", slug: "deepavali-gettogether", chapter: "chennai", daysFromNow: 12, description: "Families welcome. Lunch, games for the children and a short cultural programme in the evening. Bring sweets to share.", location: "Sri Kapaleeshwarar Temple Hall, Mylapore" },
  { title: "Matrimony Meet — Parents Session", slug: "matrimony-meet-parents", chapter: "coimbatore", daysFromNow: 26, description: "An informal session for parents looking for alliances. Bring horoscopes and profile printouts if you have them.", location: "Community Hall, R.S. Puram" },
  { title: "Business Owners Breakfast", slug: "business-owners-breakfast", chapter: "chennai", daysFromNow: 5, description: "Monthly meet for community business owners. Introductions, one short talk, and time to actually talk to each other.", location: "Hotel Savera, Mylapore" },
  { title: "Youth Volunteering Day", slug: "youth-volunteering-day", chapter: "madurai", daysFromNow: 40, description: "Temple cleaning in the morning, food distribution in the afternoon. Open to members aged 16 and above.", location: "Meenakshi Amman Temple, Madurai" },
  { title: "Margazhi Music Evening", slug: "margazhi-music-evening", chapter: "chennai", daysFromNow: 68, description: "Carnatic vocal and violin by community artists. Free entry for members, seating is limited.", location: "Narada Gana Sabha, Alwarpet" },
  { title: "Bengaluru Chapter Meet", slug: "bengaluru-chapter-meet", chapter: "bengaluru", daysFromNow: 19, description: "First meet for members settled in Bengaluru. Potluck lunch — bring one dish.", location: "Jayanagar Community Centre" },
] as const;

export const ABOUT_LINES = [
  "Grew up in Chennai, studied here, working here. Family is traditional but easy-going. Looking for someone who can laugh at the same things I do.",
  "I read a lot, cook badly, and take the Marina walk seriously. Close to my parents and my younger sister.",
  "Software by profession, Carnatic music by habit. Learning mridangam on weekends. Would like a partner who has their own interests.",
  "Practical and straightforward. I work in the family business and expect to keep doing so. Family comes first for me.",
  "Postgraduate, working in a bank, and happiest when there is a plan. I travel whenever I can get four days together.",
  "Teaching keeps me busy and I would not trade it. Vegetarian household, temple every Friday, and a weakness for filter coffee.",
  "I moved to Bengaluru for work but come home every month. Looking for someone comfortable in both worlds.",
  "Quiet by nature, not shy. I paint, I run, and I am done with the city noise. Would like to settle somewhere calmer eventually.",
] as const;

export const FAMILY_NOTES = [
  "Father retired from the state transport department, mother is a homemaker. One younger brother, studying engineering.",
  "Both parents are teachers. Elder sister married and settled in Coimbatore.",
  "Family runs a textile shop in the town for over forty years. Two brothers, both in the business.",
  "Father is an advocate, mother runs a small tailoring unit from home. I am the only child.",
  "Traditional family, temple-going, but nobody is rigid about it. Younger sister is in medical college.",
  "Father passed away five years ago. Mother and I live together. One elder brother, married, in Dubai.",
] as const;
