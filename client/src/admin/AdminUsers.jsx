import { emptyUser } from "../constants";
import CrudPanel from "./CrudPanel.jsx";

export default function AdminUsers() {
  return (
    <CrudPanel
      title="User management"
      endpoint="/admin/users"
      emptyItem={emptyUser}
      columns={["id", "fullname", "email", "phone", "gender", "age"]}
      collectionKey="users"
    />
  );
}
