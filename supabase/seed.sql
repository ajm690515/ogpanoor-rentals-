-- ============================================================================
-- OGPANOOR RENTALS — Optional Sample Fleet Seed Data
-- Run AFTER migrations 0001–0004 in the Supabase SQL Editor.
-- Safe to re-run (skips existing slugs).
-- Upload real car photos later inside /admin/cars/[id].
-- ============================================================================

insert into public.cars (
  slug, name, brand, model, year, plate_number,
  category, transmission, fuel_type, seats,
  daily_rate, security_deposit, status,
  description, features, is_published, show_on_homepage
)
values
  (
    'toyota-innova-crysta-2023',
    'Toyota Innova Crysta',
    'Toyota',
    'Innova Crysta GX',
    2023,
    'KL-58-AA-1001',
    'MPV',
    'Automatic',
    'Diesel',
    7,
    3800,
    5000,
    'available',
    'Spacious 7-seater ideal for family trips, airport transfers, and long highway drives across Kerala with dual-zone climate control.',
    array['Dual-Zone AC', 'Rear Parking Camera', 'Apple CarPlay & Android Auto', 'Captain Seats', 'Large Luggage Space', 'ABS & Airbags'],
    true,
    true
  ),
  (
    'hyundai-creta-sx-2024',
    'Hyundai Creta SX',
    'Hyundai',
    'Creta SX IVT',
    2024,
    'KL-58-AA-2042',
    'SUV',
    'Automatic',
    'Petrol',
    5,
    3100,
    4000,
    'available',
    'Modern compact SUV with smooth automatic transmission, panoramic sunroof, and commanding road visibility for both city and hill drives.',
    array['Panoramic Sunroof', 'Cruise Control', 'Ventilated Front Seats', 'Reverse Camera', 'Keyless Entry', 'USB-C Fast Charging'],
    true,
    true
  ),
  (
    'maruti-swift-zxi-2024',
    'Maruti Swift ZXi',
    'Maruti Suzuki',
    'Swift ZXi',
    2024,
    'KL-58-AB-3118',
    'Hatchback',
    'Manual',
    'Petrol',
    5,
    1650,
    2500,
    'available',
    'Nimble, fuel-efficient hatchback perfect for everyday errands, solo travel, and tight town parking around Panoor and Kannur.',
    array['Excellent Fuel Economy', 'Touchscreen Infotainment', 'Rear AC Vents', 'Steering Audio Controls', 'Push Button Start'],
    true,
    true
  ),
  (
    'honda-city-vx-2023',
    'Honda City VX',
    'Honda',
    'City VX CVT',
    2023,
    'KL-58-AB-4405',
    'Sedan',
    'Automatic',
    'Petrol',
    5,
    2700,
    4000,
    'available',
    'Refined executive sedan offering generous rear legroom, silent cabin comfort, and effortless CVT driving for business and weddings.',
    array['LaneWatch Camera', 'Sunroof', 'Automatic Climate Control', 'Plush Rear Armrest', 'Large Boot Capacity'],
    true,
    true
  ),
  (
    'mahindra-xuv700-ax5-2023',
    'Mahindra XUV700 AX5',
    'Mahindra',
    'XUV700 AX5',
    2023,
    'KL-58-AC-5120',
    'SUV',
    'Manual',
    'Diesel',
    7,
    4200,
    6000,
    'available',
    'Powerful 7-seater SUV engineered for Wayanad ghat roads and extended weekend getaways with bold styling and top safety ratings.',
    array['Skyroof', 'Dual HD Displays', '7-Seat Flexibility', '6 Airbags', 'High Ground Clearance'],
    true,
    true
  ),
  (
    'maruti-baleno-alpha-2023',
    'Maruti Baleno Alpha',
    'Maruti Suzuki',
    'Baleno Alpha AMT',
    2023,
    'KL-58-AC-6089',
    'Hatchback',
    'Automatic',
    'Petrol',
    5,
    1950,
    3000,
    'maintenance',
    'Premium hatchback featuring a 360-degree camera, heads-up display, and relaxed automatic drive for stress-free city trips.',
    array['360° Camera', 'Head-Up Display', 'Cruise Control', 'LED Projector Headlamps', 'Auto Climate Control'],
    true,
    false
  )
on conflict (slug) do nothing;
