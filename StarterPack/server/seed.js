import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import DriverProfile from './models/DriverProfile.js';
import FareRule from './models/FareRule.js';
import Ride from './models/Ride.js';
import Message from './models/Message.js';
import Bus from './models/Bus.js';
import BusRoute from './models/BusRoute.js';
import BusSchedule from './models/BusSchedule.js';
import BusBooking from './models/BusBooking.js';
import Payment from './models/Payment.js';
import Promotion from './models/Promotion.js';
import Notification from './models/Notification.js';
import SafetyAlert from './models/SafetyAlert.js';

dotenv.config();

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing RideNow collections...');
  await Promise.all([
    User.deleteMany({}),
    DriverProfile.deleteMany({}),
    FareRule.deleteMany({}),
    Ride.deleteMany({}),
    Message.deleteMany({}),
    Bus.deleteMany({}),
    BusRoute.deleteMany({}),
    BusSchedule.deleteMany({}),
    BusBooking.deleteMany({}),
    Payment.deleteMany({}),
    Promotion.deleteMany({}),
    Notification.deleteMany({}),
    SafetyAlert.deleteMany({})
  ]);

  console.log('Creating users across all roles...');
  const admin = await User.create({
    name: 'Aarav Admin',
    email: 'admin@ridenow.com',
    password: 'Admin@123',
    phone: '9800000001',
    role: 'admin',
    emergencyContact: { name: 'Control Desk', phone: '112' }
  });

  const rider1 = await User.create({
    name: 'Riya Sharma',
    email: 'rider@ridenow.com',
    password: 'Rider@123',
    phone: '9800000002',
    role: 'user',
    emergencyContact: { name: 'Meera Sharma', phone: '9800000099' }
  });

  const rider2 = await User.create({
    name: 'Karan Verma',
    email: 'karan@ridenow.com',
    password: 'Rider@123',
    phone: '9800000003',
    role: 'user',
    emergencyContact: { name: 'Rohit Verma', phone: '9800000088' }
  });

  const driver1 = await User.create({
    name: 'Vikram Singh',
    email: 'driver@ridenow.com',
    password: 'Driver@123',
    phone: '9800000004',
    role: 'driver'
  });

  const driver2 = await User.create({
    name: 'Suresh Nair',
    email: 'bike.driver@ridenow.com',
    password: 'Driver@123',
    phone: '9800000005',
    role: 'driver'
  });

  const pendingDriver = await User.create({
    name: 'Manoj Kumar',
    email: 'pending.driver@ridenow.com',
    password: 'Driver@123',
    phone: '9800000006',
    role: 'driver'
  });

  const operator = await User.create({
    name: 'Deccan Travels Operator',
    email: 'operator@ridenow.com',
    password: 'Operator@123',
    phone: '9800000007',
    role: 'bus_operator'
  });

  console.log('Creating driver profiles...');
  const dp1 = await DriverProfile.create({
    user: driver1._id,
    licenseNumber: 'KA01-2021-889912',
    licenseExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 3),
    vehicleType: 'cab',
    vehicleModel: 'Hyundai Aura',
    vehicleNumber: 'KA01AB4521',
    vehicleColor: 'White',
    approvalStatus: 'approved',
    isAvailable: true,
    currentLocation: { address: 'MG Road Metro', lat: 12.9756, lng: 77.6066 },
    rating: 4.8,
    ratingCount: 14,
    totalEarnings: 3420
  });

  const dp2 = await DriverProfile.create({
    user: driver2._id,
    licenseNumber: 'KA03-2022-441120',
    licenseExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 2),
    vehicleType: 'bike',
    vehicleModel: 'TVS Apache RTR 160',
    vehicleNumber: 'KA03XY9012',
    vehicleColor: 'Matte Black',
    approvalStatus: 'approved',
    isAvailable: true,
    currentLocation: { address: 'Indiranagar 100ft Road', lat: 12.9784, lng: 77.6408 },
    rating: 4.9,
    ratingCount: 22,
    totalEarnings: 1850
  });

  await DriverProfile.create({
    user: pendingDriver._id,
    licenseNumber: 'KA05-2020-776543',
    licenseExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 4),
    vehicleType: 'auto',
    vehicleModel: 'Bajaj RE Compact',
    vehicleNumber: 'KA05CD3311',
    vehicleColor: 'Yellow & Green',
    approvalStatus: 'pending',
    isAvailable: false,
    currentLocation: { address: 'Koramangala 4th Block', lat: 12.9352, lng: 77.6245 }
  });

  console.log('Creating smart fare rules...');
  await FareRule.insertMany([
    {
      vehicleType: 'bike',
      baseFare: 20,
      perKmRate: 8,
      perMinuteRate: 1,
      minimumFare: 25,
      surgeMultiplier: 1,
      isActive: true
    },
    {
      vehicleType: 'auto',
      baseFare: 30,
      perKmRate: 12,
      perMinuteRate: 1.5,
      minimumFare: 40,
      surgeMultiplier: 1,
      isActive: true
    },
    {
      vehicleType: 'cab',
      baseFare: 50,
      perKmRate: 16,
      perMinuteRate: 2,
      minimumFare: 70,
      surgeMultiplier: 1,
      isActive: true
    }
  ]);

  console.log('Creating promotions...');
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await Promotion.insertMany([
    {
      code: 'RIDE20',
      title: '20% Off Local Rides',
      description: 'Get 20% off up to ₹100 on bikes, autos, and cabs.',
      applicableTo: 'ride',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscount: 100,
      minOrderAmount: 50,
      validUntil: nextMonth,
      isActive: true,
      createdBy: admin._id
    },
    {
      code: 'BUS100',
      title: 'Flat ₹100 Off Bus Tickets',
      description: 'Save ₹100 on intercity bus bookings above ₹400.',
      applicableTo: 'bus',
      discountType: 'flat',
      discountValue: 100,
      maxDiscount: 100,
      minOrderAmount: 400,
      validUntil: nextMonth,
      isActive: true,
      createdBy: admin._id
    },
    {
      code: 'FIRST50',
      title: 'Welcome ₹50 Off',
      description: 'Flat ₹50 discount on any RideNow ride or bus ticket.',
      applicableTo: 'all',
      discountType: 'flat',
      discountValue: 50,
      maxDiscount: 50,
      minOrderAmount: 100,
      validUntil: nextMonth,
      isActive: true,
      createdBy: admin._id
    }
  ]);

  console.log('Creating buses, routes, and schedules...');
  const [bus1, bus2, bus3] = await Bus.insertMany([
    {
      operator: operator._id,
      busName: 'Deccan Express Gold',
      busNumber: 'KA01F8801',
      busType: 'Volvo Multi-Axle',
      totalSeats: 36,
      amenities: ['AC', 'WiFi', 'Charging Point', 'Water Bottle']
    },
    {
      operator: operator._id,
      busName: 'Sahyadri Sleeper',
      busNumber: 'KA01F8802',
      busType: 'AC Sleeper',
      totalSeats: 30,
      amenities: ['AC', 'Blanket', 'Reading Light', 'Charging Point']
    },
    {
      operator: operator._id,
      busName: 'Metro Shuttle',
      busNumber: 'KA01F8803',
      busType: 'AC Seater',
      totalSeats: 40,
      amenities: ['AC', 'Charging Point']
    }
  ]);

  const [route1, route2, route3] = await BusRoute.insertMany([
    {
      operator: operator._id,
      routeName: 'Bengaluru to Mysuru Highway',
      origin: 'Bengaluru',
      destination: 'Mysuru',
      stops: ['Kengeri', 'Ramanagara', 'Mandya'],
      distanceKm: 145,
      estimatedDuration: '3h 15m'
    },
    {
      operator: operator._id,
      routeName: 'Bengaluru to Chennai Express',
      origin: 'Bengaluru',
      destination: 'Chennai',
      stops: ['Hosur', 'Krishnagiri', 'Vellore'],
      distanceKm: 345,
      estimatedDuration: '6h 30m'
    },
    {
      operator: operator._id,
      routeName: 'Bengaluru to Hyderabad Overnight',
      origin: 'Bengaluru',
      destination: 'Hyderabad',
      stops: ['Devanahalli', 'Anantapur', 'Kurnool'],
      distanceKm: 570,
      estimatedDuration: '9h 00m'
    }
  ]);

  const tomorrowMorning = new Date();
  tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
  tomorrowMorning.setHours(7, 30, 0, 0);

  const tomorrowMorningArr = new Date(tomorrowMorning.getTime() + 3.25 * 60 * 60 * 1000);

  const tomorrowAfternoon = new Date();
  tomorrowAfternoon.setDate(tomorrowAfternoon.getDate() + 1);
  tomorrowAfternoon.setHours(14, 0, 0, 0);
  const tomorrowAfternoonArr = new Date(tomorrowAfternoon.getTime() + 6.5 * 60 * 60 * 1000);

  const tomorrowNight = new Date();
  tomorrowNight.setDate(tomorrowNight.getDate() + 1);
  tomorrowNight.setHours(21, 30, 0, 0);
  const tomorrowNightArr = new Date(tomorrowNight.getTime() + 9 * 60 * 60 * 1000);

  const [sched1, sched2, sched3] = await BusSchedule.insertMany([
    {
      operator: operator._id,
      bus: bus3._id,
      route: route1._id,
      departureTime: tomorrowMorning,
      arrivalTime: tomorrowMorningArr,
      farePerSeat: 380,
      bookedSeats: ['S1', 'S2', 'S5']
    },
    {
      operator: operator._id,
      bus: bus1._id,
      route: route2._id,
      departureTime: tomorrowAfternoon,
      arrivalTime: tomorrowAfternoonArr,
      farePerSeat: 750,
      bookedSeats: ['S3', 'S4']
    },
    {
      operator: operator._id,
      bus: bus2._id,
      route: route3._id,
      departureTime: tomorrowNight,
      arrivalTime: tomorrowNightArr,
      farePerSeat: 1150,
      bookedSeats: ['S7', 'S8', 'S9']
    }
  ]);

  console.log('Creating sample rides, bus bookings, payments, notifications, and safety alerts...');
  const completedRide = await Ride.create({
    rider: rider1._id,
    driver: driver1._id,
    driverProfile: dp1._id,
    vehicleType: 'cab',
    pickup: { address: 'Indiranagar Metro Station', lat: 12.9784, lng: 77.6408 },
    destination: { address: 'Electronic City Phase 1', lat: 12.8452, lng: 77.6602 },
    distanceKm: 18,
    estimatedDurationMin: 48,
    baseFare: 50,
    distanceFare: 288,
    discountAmount: 68,
    fare: 270,
    promoCode: 'RIDE20',
    status: 'completed',
    paymentStatus: 'paid',
    rating: 5,
    feedback: 'Smooth and punctual ride!'
  });

  await Ride.create({
    rider: rider2._id,
    driver: driver2._id,
    driverProfile: dp2._id,
    vehicleType: 'bike',
    pickup: { address: 'Koramangala 4th Block', lat: 12.9352, lng: 77.6245 },
    destination: { address: 'MG Road Metro', lat: 12.9756, lng: 77.6066 },
    distanceKm: 6.5,
    estimatedDurationMin: 20,
    baseFare: 20,
    distanceFare: 52,
    discountAmount: 0,
    fare: 72,
    status: 'completed',
    paymentStatus: 'unpaid'
  });

  await Message.insertMany([
    { ride: completedRide._id, sender: rider1._id, text: 'Hi, I am standing near Gate 2.' },
    { ride: completedRide._id, sender: driver1._id, text: 'Got it! Reaching in 2 minutes.' }
  ]);

  const busBooking = await BusBooking.create({
    bookingCode: 'RNB-100201',
    rider: rider1._id,
    schedule: sched1._id,
    seats: ['S1', 'S2'],
    passengerNames: ['Riya Sharma', 'Meera Sharma'],
    totalFare: 760,
    discountAmount: 100,
    finalFare: 660,
    promoCode: 'BUS100',
    status: 'confirmed',
    paymentStatus: 'paid'
  });

  await Payment.insertMany([
    {
      user: rider1._id,
      bookingType: 'ride',
      ride: completedRide._id,
      amount: 270,
      method: 'upi',
      transactionId: 'TXN-RN-900101',
      invoiceNumber: 'INV-RN-900101',
      status: 'completed'
    },
    {
      user: rider1._id,
      bookingType: 'bus',
      busBooking: busBooking._id,
      amount: 660,
      method: 'card',
      transactionId: 'TXN-RN-900102',
      invoiceNumber: 'INV-RN-900102',
      status: 'completed'
    }
  ]);

  await Notification.insertMany([
    {
      user: rider1._id,
      title: 'Welcome to RideNow!',
      message: 'Use promo code RIDE20 for 20% off your local rides or BUS100 on bus tickets.',
      type: 'system',
      isRead: false
    },
    {
      user: driver1._id,
      title: 'Driver Account Approved',
      message: 'Your Hyundai Aura cab profile is approved and active.',
      type: 'system',
      isRead: false
    },
    {
      user: admin._id,
      title: 'Driver Pending Verification',
      message: 'Manoj Kumar submitted licence KA05-2020-776543 for approval.',
      type: 'system',
      isRead: false
    }
  ]);

  await SafetyAlert.create({
    reportedBy: rider1._id,
    ride: completedRide._id,
    alertType: 'vehicle_issue',
    location: 'Silk Board Junction',
    description: 'Minor AC cooling issue reported during afternoon traffic (resolved by driver).',
    status: 'resolved',
    adminNotes: 'Driver serviced AC filter; rider acknowledged.',
    resolvedBy: admin._id
  });

  console.log('\nSeed completed successfully!');
  console.log('Sample Accounts:');
  console.log('  Admin:        admin@ridenow.com / Admin@123');
  console.log('  Rider:        rider@ridenow.com / Rider@123');
  console.log('  Driver (Cab): driver@ridenow.com / Driver@123');
  console.log('  Driver (Bike):bike.driver@ridenow.com / Driver@123');
  console.log('  Bus Operator: operator@ridenow.com / Operator@123');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
