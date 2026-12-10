const INDIA_CITIES = [
  { name: 'Bengaluru', state: 'Karnataka', region: 'South', lat: 12.9716, lng: 77.5946, aliases: ['bangalore', 'blr'] },
  { name: 'Hyderabad', state: 'Telangana', region: 'South', lat: 17.385, lng: 78.4867, aliases: ['hyd'] },
  { name: 'Pune', state: 'Maharashtra', region: 'West', lat: 18.5204, lng: 73.8567, aliases: ['pnq'] },
  { name: 'Mumbai', state: 'Maharashtra', region: 'West', lat: 19.076, lng: 72.8777, aliases: ['bombay', 'bom'] },
  { name: 'New Delhi', state: 'Delhi', region: 'North', lat: 28.6139, lng: 77.209, aliases: ['delhi', 'ncr', 'delhi ncr'] },
  { name: 'Gurugram', state: 'Haryana', region: 'North', lat: 28.4595, lng: 77.0266, aliases: ['gurgaon'] },
  { name: 'Noida', state: 'Uttar Pradesh', region: 'North', lat: 28.5355, lng: 77.391, aliases: ['greater noida'] },
  { name: 'Chennai', state: 'Tamil Nadu', region: 'South', lat: 13.0827, lng: 80.2707, aliases: ['madras', 'maa'] },
  { name: 'Kolkata', state: 'West Bengal', region: 'East', lat: 22.5726, lng: 88.3639, aliases: ['calcutta', 'ccu'] },
  { name: 'Ahmedabad', state: 'Gujarat', region: 'West', lat: 23.0225, lng: 72.5714, aliases: ['amd'] },
  { name: 'Jaipur', state: 'Rajasthan', region: 'North', lat: 26.9124, lng: 75.7873, aliases: ['jai'] },
  { name: 'Kochi', state: 'Kerala', region: 'South', lat: 9.9312, lng: 76.2673, aliases: ['cochin'] },
  { name: 'Chandigarh', state: 'Chandigarh', region: 'North', lat: 30.7333, lng: 76.7794, aliases: ['mohali', 'panchkula'] },
  { name: 'Indore', state: 'Madhya Pradesh', region: 'Central', lat: 22.7196, lng: 75.8577, aliases: [] },
  { name: 'Bhubaneswar', state: 'Odisha', region: 'East', lat: 20.2961, lng: 85.8245, aliases: ['bbsr'] },
  { name: 'Thiruvananthapuram', state: 'Kerala', region: 'South', lat: 8.5241, lng: 76.9366, aliases: ['trivandrum'] },
  { name: 'Coimbatore', state: 'Tamil Nadu', region: 'South', lat: 11.0168, lng: 76.9558, aliases: [] },
  { name: 'Nagpur', state: 'Maharashtra', region: 'West', lat: 21.1458, lng: 79.0882, aliases: [] },
  { name: 'Surat', state: 'Gujarat', region: 'West', lat: 21.1702, lng: 72.8311, aliases: [] },
  { name: 'Lucknow', state: 'Uttar Pradesh', region: 'North', lat: 26.8467, lng: 80.9462, aliases: [] },
  { name: 'Vadodara', state: 'Gujarat', region: 'West', lat: 22.3072, lng: 73.1812, aliases: ['baroda'] },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', region: 'South', lat: 17.6868, lng: 83.2185, aliases: ['vizag'] },
  { name: 'Bhopal', state: 'Madhya Pradesh', region: 'Central', lat: 23.2599, lng: 77.4126, aliases: [] },
  { name: 'Patna', state: 'Bihar', region: 'East', lat: 25.5941, lng: 85.1376, aliases: [] },
  { name: 'Guwahati', state: 'Assam', region: 'Northeast', lat: 26.1445, lng: 91.7362, aliases: [] },
  { name: 'Mysuru', state: 'Karnataka', region: 'South', lat: 12.2958, lng: 76.6394, aliases: ['mysore'] },
  { name: 'Nashik', state: 'Maharashtra', region: 'West', lat: 19.9975, lng: 73.7898, aliases: [] },
  { name: 'Ranchi', state: 'Jharkhand', region: 'East', lat: 23.3441, lng: 85.3096, aliases: [] },
  { name: 'Dehradun', state: 'Uttarakhand', region: 'North', lat: 30.3165, lng: 78.0322, aliases: [] },
  { name: 'Mangaluru', state: 'Karnataka', region: 'South', lat: 12.9141, lng: 74.856, aliases: ['mangalore'] },
  { name: 'Faridabad', state: 'Haryana', region: 'North', lat: 28.4089, lng: 77.3178, aliases: [] },
  { name: 'Ghaziabad', state: 'Uttar Pradesh', region: 'North', lat: 28.6692, lng: 77.4538, aliases: [] },
  { name: 'Thane', state: 'Maharashtra', region: 'West', lat: 19.2183, lng: 72.9781, aliases: [] },
  { name: 'Navi Mumbai', state: 'Maharashtra', region: 'West', lat: 19.033, lng: 73.0297, aliases: [] },
  { name: 'Vijayawada', state: 'Andhra Pradesh', region: 'South', lat: 16.5062, lng: 80.648, aliases: [] },
];

const resolveCityCoordinates = (locationQuery) => {
  if (!locationQuery) return null;
  const normalized = String(locationQuery).trim().toLowerCase();
  if (!normalized) return null;

  const exact = INDIA_CITIES.find(
    (c) =>
      c.name.toLowerCase() === normalized ||
      c.aliases.some((a) => a === normalized)
  );
  if (exact) return { ...exact, matchType: 'city' };

  const partialCity = INDIA_CITIES.find(
    (c) =>
      normalized.includes(c.name.toLowerCase()) ||
      c.name.toLowerCase().includes(normalized) ||
      c.aliases.some((a) => normalized.includes(a))
  );
  if (partialCity) return { ...partialCity, matchType: 'city' };

  const stateMatch = INDIA_CITIES.find((c) => c.state.toLowerCase() === normalized || c.state.toLowerCase().includes(normalized));
  if (stateMatch) return { ...stateMatch, matchType: 'state' };

  const regionMatch = INDIA_CITIES.find((c) => c.region.toLowerCase() === normalized || normalized.includes(c.region.toLowerCase()));
  if (regionMatch) return { ...regionMatch, matchType: 'region' };

  return null;
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const findNearestCity = (lat, lng) => {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return null;
  let best = null;
  let bestDist = Infinity;
  for (const city of INDIA_CITIES) {
    const dist = haversineKm(Number(lat), Number(lng), city.lat, city.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }
  return best ? { ...best, distanceToCenterKm: bestDist } : null;
};

module.exports = {
  INDIA_CITIES,
  resolveCityCoordinates,
  findNearestCity,
  haversineKm,
};
