"""Airport data."""
from typing import Dict

from app.models import Airport


def init_airports() -> Dict[str, Airport]:
    airports = [
        Airport("DEL", "Indira Gandhi International", "Delhi", "India", 28.5562, 77.1000),
        Airport("BOM", "Chhatrapati Shivaji Maharaj International", "Mumbai", "India", 19.0896, 72.8656),
        Airport("BLR", "Kempegowda International", "Bengaluru", "India", 13.1986, 77.7066),
        Airport("MAA", "Chennai International", "Chennai", "India", 12.9941, 80.1709),
        Airport("CCU", "Netaji Subhas Chandra Bose International", "Kolkata", "India", 22.6547, 88.4467),
        Airport("HYD", "Rajiv Gandhi International", "Hyderabad", "India", 17.2403, 78.4294),
        Airport("CGK", "Soekarno-Hatta International", "Jakarta", "Indonesia", -6.1256, 106.6559),
        Airport("KUL", "Kuala Lumpur International", "Kuala Lumpur", "Malaysia", 2.7456, 101.7090),
        Airport("SIN", "Changi", "Singapore", "Singapore", 1.3644, 103.9915),
        Airport("BKK", "Suvarnabhumi", "Bangkok", "Thailand", 13.6900, 100.7501),
        Airport("MNL", "Ninoy Aquino International", "Manila", "Philippines", 14.5086, 121.0198),
        Airport("HKG", "Hong Kong International", "Hong Kong", "China", 22.3080, 113.9185),
        Airport("NRT", "Narita International", "Tokyo", "Japan", 35.7720, 140.3929),
        Airport("HND", "Haneda", "Tokyo", "Japan", 35.5494, 139.7798),
        Airport("KIX", "Kansai International", "Osaka", "Japan", 34.4273, 135.2440),
        Airport("DPS", "Ngurah Rai International", "Bali", "Indonesia", -8.7482, 115.1675),
    ]
    return {a.code: a for a in airports}
