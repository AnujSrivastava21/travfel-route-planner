/**
 * What we know about a city ourselves. This is the file to change by hand.
 *   at     : [lat, lng] of the city. A place up to NEAR_KM away counts as this city
 *   bus    : the name of the main bus stand. Without it the app says "Bus stand not added yet"
 *   train  : [station code, km by road]. Only where the app does not find the right one by itself. The km are used
 *            when the station is not on the road of the trip, otherwise they are measured
 *   flight : [airport code, km by road]. The same for airports
 * The codes are in stations.js and airports.js. Without train or flight, the app finds the nearest one by itself.
 */
export const NEAR_KM = 15;

export const CITIES = [
  // Sikkim, North Bengal and the North East
  { name: 'Gangtok', at: [27.331, 88.614], train: ['NJP', 120], flight: ['IXB', 125], bus: 'SNT Bus Stand' },
  { name: 'Pelling', at: [27.301, 88.234], train: ['NJP', 130], flight: ['IXB', 130] },
  { name: 'Lachung', at: [27.689, 88.743], train: ['NJP', 235], flight: ['IXB', 240] },
  { name: 'Darjeeling', at: [27.041, 88.266], train: ['NJP', 70], flight: ['IXB', 70], bus: 'Chowk Bazaar Bus Stand' },
  { name: 'Kalimpong', at: [27.059, 88.469], train: ['NJP', 70], flight: ['IXB', 75] },
  { name: 'Siliguri', at: [26.727, 88.395], bus: 'Tenzing Norgay Bus Terminus' },
  { name: 'Guwahati', at: [26.145, 91.736], bus: 'ISBT Guwahati (Betkuchi)' },
  { name: 'Shillong', at: [25.579, 91.893], train: ['GHY', 100], flight: ['SHL', 30] },
  { name: 'Cherrapunji', at: [25.27, 91.732], train: ['GHY', 150] },
  { name: 'Tawang', at: [27.586, 91.859], train: ['GHY', 435], flight: ['GAU', 450] },
  { name: 'Itanagar', at: [27.084, 93.605], train: ['NHLN', 15], flight: ['HGI', 25] },
  { name: 'Kohima', at: [25.674, 94.11], train: ['DMV', 75], flight: ['DMU', 70] },
  { name: 'Imphal', at: [24.817, 93.937], train: ['DMV', 205] },
  { name: 'Aizawl', at: [23.727, 92.718], train: ['SANG', 20], flight: ['AJL', 32] },

  // Himachal, Punjab and Chandigarh
  { name: 'Shimla', at: [31.105, 77.173], train: ['KLK', 90], flight: ['SLV', 22], bus: 'ISBT Tutikandi' },
  { name: 'Manali', at: [32.24, 77.189], train: ['CDG', 290], flight: ['IXC', 300], bus: 'Manali Bus Stand' },
  { name: 'Keylong', at: [32.571, 77.032], train: ['CDG', 330], flight: ['IXC', 340], bus: 'Keylong Bus Stand' },
  { name: 'Mandi', at: [31.708, 76.932], train: ['CDG', 185], flight: ['IXC', 195], bus: 'Mandi Bus Stand' },
  { name: 'Kaza (Spiti)', at: [32.227, 78.07], train: ['KLK', 505], flight: ['IXC', 530] },
  { name: 'Reckong Peo (Kalpa)', at: [31.538, 78.275], train: ['KLK', 310], flight: ['IXC', 340] },
  { name: 'Narkanda', at: [31.257, 77.46], train: ['KLK', 150], flight: ['SLV', 85] },
  { name: 'Kasauli', at: [30.9, 76.965], train: ['KLK', 27], flight: ['IXC', 60] },
  { name: 'Kullu', at: [31.958, 77.11], train: ['CDG', 250], flight: ['IXC', 260], bus: 'Kullu Bus Stand' },
  { name: 'Kasol', at: [32.01, 77.315], train: ['CDG', 270], flight: ['IXC', 280] },
  { name: 'Dharamshala', at: [32.219, 76.323], train: ['PTKC', 90], flight: ['DHM', 15], bus: 'Dharamshala Bus Stand' },
  { name: 'Palampur', at: [32.11, 76.537], train: ['PTKC', 112], flight: ['DHM', 38] },
  { name: 'Bir Billing', at: [32.044, 76.722], train: ['PTKC', 140], flight: ['DHM', 65] },
  { name: 'Dalhousie', at: [32.539, 75.971], train: ['PTKC', 85], flight: ['DHM', 120] },
  { name: 'Chandigarh', at: [30.733, 76.779], bus: 'ISBT Sector 43' },
  { name: 'Amritsar', at: [31.634, 74.872], bus: 'Amritsar Bus Stand (ISBT)' },

  // Jammu, Kashmir and Ladakh
  { name: 'Srinagar', at: [34.084, 74.797], train: ['SINA', 10], flight: ['SXR', 12], bus: 'Tourist Reception Centre (TRC)' },
  { name: 'Pahalgam', at: [34.016, 75.315], train: ['ANT', 45], flight: ['SXR', 95] },
  { name: 'Gulmarg', at: [34.048, 74.38], train: ['SINA', 55], flight: ['SXR', 55] },
  { name: 'Sonamarg', at: [34.304, 75.294], train: ['SINA', 90], flight: ['SXR', 95] },
  { name: 'Leh', at: [34.153, 77.577], train: ['SINA', 425], flight: ['IXL', 4], bus: 'Leh Bus Stand' },
  { name: 'Kargil', at: [34.557, 76.126], train: ['SINA', 210], flight: ['SXR', 215] },
  { name: 'Jammu', at: [32.727, 74.857], bus: 'Jammu Bus Stand' },
  { name: 'Patnitop', at: [33.087, 75.33], train: ['UHP', 45], flight: ['IXJ', 110] },

  // Uttarakhand
  { name: 'Dehradun', at: [30.317, 78.032], bus: 'ISBT Dehradun' },
  { name: 'Mussoorie', at: [30.46, 78.066], train: ['DDN', 35], flight: ['DED', 60], bus: 'Library Bus Stand' },
  { name: 'Haridwar', at: [29.946, 78.164], bus: 'Haridwar Bus Stand' },
  { name: 'Rishikesh', at: [30.087, 78.268], train: ['YNRK', 4], flight: ['DED', 20], bus: 'ISBT Rishikesh' },
  { name: 'Nainital', at: [29.38, 79.463], train: ['KGM', 35], flight: ['PGH', 70], bus: 'Tallital Bus Stand' },
  { name: 'Mukteshwar', at: [29.472, 79.648], train: ['KGM', 62], flight: ['PGH', 95] },
  { name: 'Almora', at: [29.597, 79.659], train: ['KGM', 85], flight: ['PGH', 120] },
  { name: 'Ranikhet', at: [29.643, 79.432], train: ['KGM', 80], flight: ['PGH', 115] },
  { name: 'Joshimath', at: [30.555, 79.565], train: ['YNRK', 250], flight: ['DED', 270] },
  { name: 'Badrinath', at: [30.744, 79.493], train: ['YNRK', 295], flight: ['DED', 315] },
  { name: 'Kedarnath', at: [30.735, 79.067], train: ['YNRK', 215], flight: ['DED', 235] },
  { name: 'Lansdowne', at: [29.838, 78.687], train: ['KTW', 40], flight: ['DED', 150] },

  // Uttar Pradesh and Delhi
  { name: 'Delhi', at: [28.632, 77.219], train: ['NDLS', 3], flight: ['DEL', 16], bus: 'Kashmere Gate ISBT' },
  { name: 'Prayagraj', at: [25.436, 81.846], train: ['PRYJ', 3], flight: ['IXD', 12], bus: 'Civil Lines Bus Stand' },
  { name: 'Varanasi', at: [25.318, 82.974], train: ['BSB', 4], flight: ['VNS', 25], bus: 'Varanasi Cantt Bus Station' },
  { name: 'Lucknow', at: [26.847, 80.946], bus: 'Alambagh Bus Station' },
  { name: 'Kanpur', at: [26.45, 80.332], bus: 'Jhakarkati Bus Station' },
  { name: 'Agra', at: [27.177, 78.008], bus: 'ISBT Agra' },
  { name: 'Ayodhya', at: [26.799, 82.204], train: ['AY', 2], flight: ['AYJ', 12], bus: 'Ayodhya Dham Bus Station' },
  { name: 'Vrindavan', at: [27.565, 77.659], train: ['MTJ', 12] },
  { name: 'Gorakhpur', at: [26.76, 83.373], bus: 'Gorakhpur Bus Station' },

  // Rajasthan and Gujarat
  { name: 'Jaipur', at: [26.912, 75.787], bus: 'Sindhi Camp Bus Stand' },
  { name: 'Udaipur', at: [24.585, 73.712], bus: 'Udiapole Bus Stand' },
  { name: 'Jodhpur', at: [26.239, 73.024], bus: 'Raika Bagh Bus Stand' },
  { name: 'Ajmer', at: [26.45, 74.64], bus: 'Ajmer Bus Stand' },
  { name: 'Pushkar', at: [26.49, 74.551], train: ['AII', 15], flight: ['KQH', 40] },
  { name: 'Mount Abu', at: [24.593, 72.716], train: ['ABR', 28], flight: ['UDR', 165], bus: 'Mount Abu Bus Stand' },
  { name: 'Ahmedabad', at: [23.023, 72.571], bus: 'Geeta Mandir Bus Stand' },
  { name: 'Statue of Unity', at: [21.838, 73.719], train: ['EKNR', 6], flight: ['BDQ', 90] },
  { name: 'Somnath', at: [20.888, 70.401], train: ['VRL', 7] },

  // Madhya Pradesh, Maharashtra and Goa
  { name: 'Bhopal', at: [23.26, 77.413], bus: 'ISBT Bhopal' },
  { name: 'Indore', at: [22.72, 75.858], bus: 'Sarwate Bus Stand' },
  { name: 'Jabalpur', at: [23.181, 79.986], bus: 'ISBT Jabalpur' },
  { name: 'Pachmarhi', at: [22.467, 78.434], train: ['PPI', 52], flight: ['BHO', 210], bus: 'Pachmarhi Bus Stand' },
  { name: 'Mumbai', at: [19.076, 72.878], train: ['CSMT', 17], flight: ['BOM', 5], bus: 'Mumbai Central Bus Depot' },
  { name: 'Pune', at: [18.52, 73.857], bus: 'Swargate Bus Stand' },
  { name: 'Nagpur', at: [21.146, 79.088], bus: 'Ganeshpeth Bus Stand' },
  { name: 'Mahabaleshwar', at: [17.925, 73.658], train: ['STR', 55], flight: ['PNQ', 125], bus: 'Mahabaleshwar Bus Stand' },
  { name: 'Goa', at: [15.299, 74.124], train: ['MAO', 20], flight: ['GOI', 40] },
  { name: 'Panaji', at: [15.491, 73.828], train: ['KRMI', 12], flight: ['GOI', 28], bus: 'Kadamba Bus Stand' },

  // The South
  { name: 'Bengaluru', at: [12.972, 77.595], train: ['SBC', 4], flight: ['BLR', 36], bus: 'Majestic (Kempegowda) Bus Station' },
  { name: 'Mysuru', at: [12.296, 76.639], bus: 'Mysuru Suburban Bus Stand' },
  { name: 'Madikeri (Coorg)', at: [12.424, 75.738], train: ['MYS', 120], flight: ['CNN', 90], bus: 'Madikeri Bus Stand' },
  { name: 'Chikkamagaluru', at: [13.316, 75.772], train: ['DRU', 40], flight: ['IXE', 150] },
  { name: 'Hampi', at: [15.335, 76.46], train: ['HPT', 13], flight: ['HBX', 165] },
  { name: 'Hyderabad', at: [17.385, 78.487], train: ['SC', 8], flight: ['HYD', 25], bus: 'Mahatma Gandhi Bus Station (MGBS)' },
  { name: 'Vijayawada', at: [16.506, 80.648], bus: 'Pandit Nehru Bus Station' },
  { name: 'Visakhapatnam', at: [17.687, 83.218], train: ['VSKP', 8], flight: ['VTZ', 50], bus: 'Dwaraka Bus Station' },
  { name: 'Araku Valley', at: [18.327, 82.877], train: ['VSKP', 115] },
  { name: 'Chennai', at: [13.083, 80.27], train: ['MAS', 1], flight: ['MAA', 18], bus: 'Kilambakkam Bus Terminus' },
  { name: 'Mahabalipuram', at: [12.621, 80.194], train: ['CGL', 30], flight: ['MAA', 55] },
  { name: 'Ooty', at: [11.41, 76.695], train: ['CBE', 85], flight: ['CJB', 95], bus: 'Ooty Bus Stand' },
  { name: 'Coonoor', at: [11.353, 76.796], train: ['CBE', 70], flight: ['CJB', 80] },
  { name: 'Kodaikanal', at: [10.238, 77.489], train: ['KQN', 80], flight: ['IXM', 120], bus: 'Kodaikanal Bus Stand' },
  { name: 'Coimbatore', at: [11.017, 76.956], bus: 'Gandhipuram Bus Stand' },
  { name: 'Madurai', at: [9.925, 78.12], bus: 'Mattuthavani Bus Stand' },
  { name: 'Munnar', at: [10.089, 77.06], train: ['AWY', 110], flight: ['COK', 110], bus: 'Munnar KSRTC Bus Stand' },
  { name: 'Thekkady', at: [9.603, 77.161], train: ['KTYM', 110], flight: ['IXM', 140] },
  { name: 'Wayanad (Kalpetta)', at: [11.61, 76.083], train: ['CLT', 72], flight: ['CCJ', 90] },
  { name: 'Kochi', at: [9.931, 76.267], train: ['ERS', 6], flight: ['COK', 35], bus: 'Vyttila Mobility Hub' },
  { name: 'Thiruvananthapuram', at: [8.524, 76.937], bus: 'Thampanoor Bus Stand' },

  // The East
  { name: 'Kolkata', at: [22.573, 88.364], train: ['HWH', 4], flight: ['CCU', 16], bus: 'Esplanade Bus Stand' },
  { name: 'Patna', at: [25.594, 85.138], bus: 'Patliputra Bus Terminal (ISBT)' },
  { name: 'Ranchi', at: [23.344, 85.31], bus: 'Khadgarha Bus Stand' },
  { name: 'Bhubaneswar', at: [20.296, 85.825], bus: 'Baramunda Bus Stand' },
  { name: 'Puri', at: [19.813, 85.831], bus: 'Puri Bus Stand' },
];
