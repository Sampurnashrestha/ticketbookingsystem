export const publicNav = [
  ["Home", "/"],
  ["Routes", "/routes"],
  ["Buses", "/buses"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export const cityOptions = [
  "Kathmandu",
  "Pokhara",
  "Chitwan",
  "Butwal",
  "Dharan",
  "Biratnagar",
  "Nepalgunj",
  "Janakpur",
  "Lumbini",
];

export const emptyBus = {
  from_city: "Kathmandu",
  to_city: "Pokhara",
  travel_date: "",
  bus_name: "",
  departure_time: "",
  arrival_time: "",
  price: "",
  available_seats: "",
  image: "",
};

export const emptyUser = {
  fullname: "",
  email: "",
  password: "",
  phone: "",
  gender: "",
  age: "",
  address: "",
};

export const emptyRoute = {
  from_city: "Kathmandu",
  to_city: "Pokhara",
  base_price: "",
  image: "",
};
