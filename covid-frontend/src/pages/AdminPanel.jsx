import { useEffect, useState } from "react";
import { getAllUsers, updateUser } from "../services/adminServices.js";

const PAGE_SIZE = 10;

const AdminPanel = () => {
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadUsers = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const response = await getAllUsers({
          page,
          size: PAGE_SIZE,
          search,
          role: roleFilter,
          enabled: statusFilter,
          signal: controller.signal,
        });
        setUsersPage(response);
        setUsers(response.content);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error.response?.data?.message ||
              error.response?.data?.detail ||
              error.message ||
              "Unable to load users.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };
    loadUsers();
    return () => controller.abort();
  }, [page, reloadKey, roleFilter, search, statusFilter]);

  const editUser = (userId) => {
    const user = users.find((user) => user.id === userId);

    if (user) {
      setSaveError("");
      setEditingUser({ ...user });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setEditingUser((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }
    try {
      setIsSaving(true);
      setSaveError("");
      const updatedUser = await updateUser(editingUser.id, {
        name: editingUser.name,
        email: editingUser.email,
        role: editingUser.role,
        enabled: editingUser.enabled,
      });

      setUsers((prevUsers) => prevUsers.map((user) =>
        user.id === updatedUser.id ? updatedUser : user,
      ));
      setReloadKey((current) => current + 1);

      setEditingUser(null);
    } catch (error) {
      setSaveError(
        error.response?.data?.message ||
          error.response?.data?.detail ||
          error.message ||
          "Unable to update the user.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (!isSaving) {
      setEditingUser(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-2">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>

        <p className="mt-1 text-gray-500">
          Manage registered users and their account details.
        </p>
      </div>

      <div className="mb-5 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-3">
        <label>
          <span className="mb-1 block text-xs font-medium text-gray-600">Search name or email</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Search users"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-gray-600">Role</span>
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(0);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All roles</option>
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-gray-600">Account status</span>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(0);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm  ">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800">
            User Management
          </h2>

          <p className="text-sm text-gray-500">
            {usersPage?.totalElements ?? 0} matching users
          </p>
        </div>

        {loadError && (
          <p role="alert" className="px-6 py-4 text-sm text-red-700">{loadError}</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">User Since</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Last Updated</th>
                <th className="px-3 py-2 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {isLoading && (
                <tr><td colSpan="8" className="px-3 py-8 text-center text-gray-500">Loading users…</td></tr>
              )}
              {users.map((user) => (
                <tr key={user.id} className="transition hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium text-gray-700">
                    {user.id}
                  </td>

                  <td className="px-3 py-2 font-medium text-gray-900">
                    {user.name}
                  </td>

                  <td className="px-3 py-2 text-gray-600">{user.email}</td>

                  <td className="px-3 py-2">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                      {user.role}
                    </span>
                  </td>

                  <td className="px-3 py-2 text-gray-600">
                    {new Date(user.createdAt).toLocaleString("en-IN")}
                  </td>

                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        user.enabled
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.enabled ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-3 py-2 text-gray-600">
                    {new Date(user.updatedAt).toLocaleString("en-IN")}
                  </td>

                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => editUser(user.id)}
                      className="rounded-lg border border-gray-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-200"
                    >
                      ✍🏻
                    </button>
                  </td>
                </tr>
              ))}
              {!isLoading && !loadError && users.length === 0 && (
                <tr><td colSpan="8" className="px-3 py-8 text-center text-gray-500">No users match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {usersPage && (
          <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
            <p className="text-xs text-gray-500">
              Page {usersPage.totalPages === 0 ? 0 : usersPage.number + 1} of {usersPage.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isLoading || usersPage.first}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={isLoading || usersPage.last}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            {/* Dialog Header */}
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Edit User
                </h2>

                <p className="text-sm text-gray-500">
                  Update user account details
                </p>
              </div>

              <button
                onClick={handleCancel}
                className="text-2xl text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            {/* Form */}
            <div className="space-y-5 px-6 py-6">
              {saveError && (
                <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {saveError}
                </p>
              )}
              {/* Name */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={editingUser.name || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  value={editingUser.email || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Role */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Role
                </label>

                <select
                  name="role"
                  value={editingUser.role || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-gray-500 focus:ring-2 focus:ring-gray-100"
                >
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>

                <select
                  name="enabled"
                  value={editingUser.enabled ? "true" : "false"}
                  onChange={(e) =>
                    setEditingUser((prev) => ({
                      ...prev,
                      enabled: e.target.value === "true",
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 border-t bg-gray-50 px-6 py-4">
              <button
                onClick={handleCancel}
                className="rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={isSaving}
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
