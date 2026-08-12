import { emptyRoute } from "../constants";
import CrudPanel from "./CrudPanel.jsx";

export default function AdminRoutes() {
  return (
    <CrudPanel
      title="Route management"
      endpoint="/admin/routes"
      emptyItem={emptyRoute}
      columns={["image", "id", "from_city", "to_city", "base_price", "bus_count"]}
      collectionKey="routes"
      hasImageUpload
    />
  );
}
