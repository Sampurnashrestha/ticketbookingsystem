import { emptyBus } from "../constants";
import CrudPanel from "./CrudPanel.jsx";

export default function AdminBuses() {
  return (
    <CrudPanel
      title="Bus management"
      endpoint="/admin/buses"
      emptyItem={emptyBus}
      columns={["image", "id", "from_city", "to_city", "travel_date", "bus_name", "departure_time", "price", "available_seats"]}
      collectionKey="buses"
      hasImageUpload
    />
  );
}
