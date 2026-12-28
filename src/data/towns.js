/**
 * TOWNS a road trip may pass: [name, lat, lng]. They name the trip strip and the places along the road ("15 km before Budaun")
 * without asking Google, so they cost nothing. The position is the town centre, to about 1 km.
 */
export const TOWNS = [
  ['Delhi', 28.61, 77.21], ['Agra', 27.18, 78.01], ['Mathura', 27.49, 77.67], ['Aligarh', 27.88, 78.08], ['Meerut', 28.98, 77.71],
  ['Muzaffarnagar', 29.47, 77.7], ['Saharanpur', 29.97, 77.55], ['Moradabad', 28.84, 78.77], ['Rampur', 28.8, 79.03], ['Bareilly', 28.37, 79.43],
  ['Budaun', 28.04, 79.13], ['Shahjahanpur', 27.88, 79.91], ['Sitapur', 27.57, 80.68], ['Lucknow', 26.85, 80.95], ['Kanpur', 26.45, 80.33],
  ['Unnao', 26.55, 80.49], ['Etawah', 26.78, 79.02], ['Mainpuri', 27.23, 79.02], ['Farrukhabad', 27.39, 79.58], ['Fatehpur', 25.93, 80.81],
  ['Prayagraj', 25.44, 81.85], ['Varanasi', 25.32, 82.99], ['Mirzapur', 25.14, 82.57], ['Jaunpur', 25.75, 82.68], ['Ayodhya', 26.8, 82.2],
  ['Gorakhpur', 26.76, 83.37], ['Rae Bareli', 26.23, 81.24], ['Sultanpur', 26.26, 82.07], ['Banda', 25.48, 80.34], ['Jhansi', 25.45, 78.57],
  ['Orai', 25.99, 79.45], ['Gwalior', 26.22, 78.18], ['Morena', 26.5, 78.0], ['Chandigarh', 30.73, 76.78], ['Ambala', 30.38, 76.78],
  ['Karnal', 29.69, 76.99], ['Panipat', 29.39, 76.97], ['Kurukshetra', 29.97, 76.88], ['Rohtak', 28.9, 76.61], ['Hisar', 29.15, 75.72],
  ['Sirsa', 29.53, 75.02], ['Gurugram', 28.46, 77.03], ['Rewari', 28.19, 76.62], ['Ludhiana', 30.9, 75.86], ['Jalandhar', 31.33, 75.58],
  ['Amritsar', 31.63, 74.87], ['Pathankot', 32.27, 75.65], ['Patiala', 30.34, 76.39], ['Bathinda', 30.21, 74.95], ['Jammu', 32.73, 74.86],
  ['Udhampur', 32.92, 75.14], ['Anantnag', 33.73, 75.15], ['Srinagar', 34.08, 74.8], ['Kargil', 34.56, 76.13], ['Leh', 34.15, 77.58],
  ['Shimla', 31.1, 77.17], ['Mandi', 31.71, 76.93], ['Kullu', 31.96, 77.11], ['Manali', 32.24, 77.19], ['Dharamshala', 32.22, 76.32],
  ['Dehradun', 30.32, 78.03], ['Haridwar', 29.95, 78.16], ['Rishikesh', 30.09, 78.27], ['Haldwani', 29.22, 79.51], ['Nainital', 29.38, 79.46],
  ['Jaipur', 26.91, 75.79], ['Ajmer', 26.45, 74.64], ['Bharatpur', 27.22, 77.49], ['Alwar', 27.55, 76.63], ['Sikar', 27.61, 75.14],
  ['Bikaner', 28.02, 73.31], ['Jodhpur', 26.24, 73.02], ['Jaisalmer', 26.91, 70.92], ['Barmer', 25.75, 71.39], ['Pali', 25.77, 73.32],
  ['Udaipur', 24.58, 73.71], ['Chittorgarh', 24.89, 74.62], ['Bhilwara', 25.35, 74.64], ['Kota', 25.18, 75.84], ['Bundi', 25.44, 75.64],
  ['Tonk', 26.17, 75.79], ['Ahmedabad', 23.02, 72.57], ['Vadodara', 22.31, 73.18], ['Surat', 21.17, 72.83], ['Rajkot', 22.3, 70.8],
  ['Jamnagar', 22.47, 70.06], ['Bhavnagar', 21.76, 72.15], ['Bhuj', 23.24, 69.67], ['Himmatnagar', 23.6, 72.96], ['Bharuch', 21.71, 73.0],
  ['Vapi', 20.39, 72.91], ['Mumbai', 19.08, 72.88], ['Thane', 19.22, 72.98], ['Pune', 18.52, 73.86], ['Nashik', 20.0, 73.79],
  ['Dhule', 20.9, 74.78], ['Jalgaon', 21.01, 75.56], ['Aurangabad', 19.88, 75.34], ['Ahmednagar', 19.09, 74.74], ['Satara', 17.68, 74.0],
  ['Kolhapur', 16.7, 74.24], ['Solapur', 17.66, 75.91], ['Nanded', 19.15, 77.31], ['Ratnagiri', 16.99, 73.31], ['Chiplun', 17.53, 73.51],
  ['Akola', 20.71, 77.0], ['Amravati', 20.93, 77.75], ['Nagpur', 21.15, 79.09], ['Goa', 15.49, 73.83], ['Belagavi', 15.85, 74.5],
  ['Hubballi', 15.36, 75.12], ['Davanagere', 14.46, 75.92], ['Chitradurga', 14.23, 76.4], ['Tumakuru', 13.34, 77.1], ['Bengaluru', 12.97, 77.59],
  ['Mysuru', 12.3, 76.64], ['Mangaluru', 12.91, 74.86], ['Udupi', 13.34, 74.75], ['Karwar', 14.81, 74.13], ['Hassan', 13.01, 76.1],
  ['Ballari', 15.14, 76.92], ['Kalaburagi', 17.33, 76.83], ['Hyderabad', 17.39, 78.49], ['Warangal', 17.97, 79.59], ['Kurnool', 15.83, 78.04],
  ['Anantapur', 14.68, 77.6], ['Vijayawada', 16.51, 80.65], ['Guntur', 16.31, 80.44], ['Nellore', 14.44, 79.99], ['Tirupati', 13.63, 79.42],
  ['Rajahmundry', 17.0, 81.8], ['Visakhapatnam', 17.69, 83.22], ['Chennai', 13.08, 80.27], ['Vellore', 12.92, 79.13], ['Krishnagiri', 12.52, 78.21],
  ['Salem', 11.66, 78.15], ['Erode', 11.34, 77.72], ['Coimbatore', 11.02, 76.96], ['Ooty', 11.41, 76.7], ['Tiruchirappalli', 10.79, 78.7],
  ['Madurai', 9.93, 78.12], ['Tirunelveli', 8.71, 77.76], ['Kanyakumari', 8.09, 77.54], ['Villupuram', 11.94, 79.49], ['Puducherry', 11.94, 79.81],
  ['Thanjavur', 10.79, 79.14], ['Kochi', 9.97, 76.28], ['Thrissur', 10.53, 76.21], ['Palakkad', 10.79, 76.65], ['Kozhikode', 11.26, 75.78],
  ['Kannur', 11.87, 75.37], ['Munnar', 10.09, 77.06], ['Alappuzha', 9.5, 76.34], ['Kollam', 8.89, 76.61], ['Thiruvananthapuram', 8.52, 76.94],
  ['Bhopal', 23.26, 77.41], ['Indore', 22.72, 75.86], ['Ujjain', 23.18, 75.78], ['Dewas', 22.96, 76.06], ['Ratlam', 23.33, 75.04],
  ['Sagar', 23.84, 78.74], ['Guna', 24.65, 77.31], ['Shivpuri', 25.43, 77.66], ['Jabalpur', 23.18, 79.95], ['Satna', 24.6, 80.83],
  ['Rewa', 24.53, 81.3], ['Katni', 23.83, 80.39], ['Khajuraho', 24.83, 79.92], ['Seoni', 22.09, 79.55], ['Raipur', 21.25, 81.63],
  ['Bilaspur', 22.08, 82.15], ['Patna', 25.59, 85.14], ['Gaya', 24.8, 85.0], ['Muzaffarpur', 26.12, 85.39], ['Sasaram', 24.95, 84.03],
  ['Bhagalpur', 25.24, 86.98], ['Purnia', 25.78, 87.47], ['Ranchi', 23.34, 85.31], ['Dhanbad', 23.8, 86.43], ['Hazaribagh', 23.99, 85.36],
  ['Jamshedpur', 22.8, 86.2], ['Kolkata', 22.57, 88.36], ['Durgapur', 23.52, 87.31], ['Bardhaman', 23.23, 87.86], ['Kharagpur', 22.35, 87.32],
  ['Malda', 25.01, 88.14], ['Siliguri', 26.73, 88.4], ['Darjeeling', 27.04, 88.26], ['Gangtok', 27.33, 88.61], ['Guwahati', 26.14, 91.74],
  ['Shillong', 25.58, 91.89], ['Tezpur', 26.63, 92.8], ['Jorhat', 26.75, 94.2], ['Bhubaneswar', 20.3, 85.82], ['Cuttack', 20.46, 85.88],
  ['Puri', 19.81, 85.83], ['Balasore', 21.49, 86.93], ['Berhampur', 19.31, 84.79], ['Sambalpur', 21.47, 83.98], ['Rourkela', 22.26, 84.85],
  ['Hardoi', 27.4, 80.13], ['Kannauj', 27.05, 79.92], ['Hapur', 28.73, 77.78], ['Sambhal', 28.59, 78.57], ['Amroha', 28.9, 78.47],
  ['Bulandshahr', 28.41, 77.85], ['Firozabad', 27.15, 78.4], ['Auraiya', 26.47, 79.51], ['Palwal', 28.14, 77.33], ['Sonipat', 28.99, 77.02],
  ['Roorkee', 29.87, 77.89], ['Barabanki', 26.93, 81.19], ['Basti', 26.8, 82.73], ['Azamgarh', 26.07, 83.19], ['Pratapgarh', 25.9, 81.95],
  ['Lalitpur', 24.69, 78.41], ['Dausa', 26.89, 76.34], ['Dholpur', 26.7, 77.89], ['Panvel', 18.99, 73.12], ['Lonavala', 18.75, 73.41],
  ['Sawantwadi', 15.91, 73.82], ['Kolar', 13.14, 78.13], ['Dindigul', 10.37, 77.98], ['Ongole', 15.51, 80.05], ['Eluru', 16.71, 81.1],
  ['Srikakulam', 18.3, 83.9], ['Nagaur', 27.2, 73.73], ['Rajsamand', 25.07, 73.88], ['Kishangarh', 26.59, 74.86], ['Godhra', 22.78, 73.61],
  ['Navsari', 20.95, 72.92], ['Nizamabad', 18.67, 78.09], ['Adilabad', 19.67, 78.53], ['Betul', 21.91, 77.9], ['Vidisha', 23.52, 77.81],
  ['Khandwa', 21.83, 76.35],
];

/** The well-known ones. They are named first when there is no room for every town. */
export const BIG_TOWNS = new Set(
  ('Delhi,Agra,Lucknow,Kanpur,Prayagraj,Varanasi,Gorakhpur,Bareilly,Meerut,Jhansi,Gwalior,Chandigarh,Ludhiana,Jalandhar,Amritsar,Jammu,' +
    'Srinagar,Shimla,Dehradun,Haridwar,Jaipur,Ajmer,Jodhpur,Udaipur,Kota,Bikaner,Ahmedabad,Vadodara,Surat,Rajkot,Mumbai,Pune,Nashik,' +
    'Aurangabad,Kolhapur,Solapur,Nagpur,Goa,Belagavi,Hubballi,Bengaluru,Mysuru,Mangaluru,Hyderabad,Warangal,Vijayawada,Visakhapatnam,' +
    'Tirupati,Chennai,Salem,Coimbatore,Madurai,Tiruchirappalli,Kochi,Kozhikode,Thiruvananthapuram,Bhopal,Indore,Ujjain,Jabalpur,Raipur,' +
    'Patna,Gaya,Ranchi,Jamshedpur,Kolkata,Siliguri,Guwahati,Bhubaneswar').split(',')
);

/** A town as a place that can be used as From or To. */
export function town(name) {
  const [, lat, lng] = TOWNS.find((x) => x[0] === name);
  return { name, lat, lng };
}
