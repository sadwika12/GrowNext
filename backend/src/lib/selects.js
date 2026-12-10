// Prisma `select` objects describing which columns are safe to send to a client.
// Using an allow-list means passwordHash can never leak by accident when a new
// column is added to the User table.
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  companyName: true,
  createdAt: true,
};