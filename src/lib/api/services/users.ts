import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { usersFixture } from "../mock/fixtures";
import { delay, notFound, paginate } from "../mock/utils";
import type { ListUsersParams, Paginated, User } from "../types";

export function listUsers(params: ListUsersParams = {}): Promise<Paginated<User>> {
  if (USE_MOCKS) {
    const search = params.search?.toLowerCase();
    const items = usersFixture.filter(
      (u) =>
        (!params.status || u.status === params.status) &&
        (!search || u.name.toLowerCase().includes(search) || u.id.toLowerCase().includes(search)),
    );
    return delay(paginate(items, params));
  }
  return http<Paginated<User>>(endpoints.users, { query: { ...params } });
}

export function getUser(id: string): Promise<User> {
  if (USE_MOCKS) {
    const user = usersFixture.find((u) => u.id === id) ?? notFound("User");
    return delay(user);
  }
  return http<User>(endpoints.user(id));
}
