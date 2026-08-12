import axios from "axios";

axios.defaults.withCredentials = true;

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});
