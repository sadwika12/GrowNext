// Where each role lands after logging in.
export const homePath = (user) => (user?.role === "ADMIN" ? "/admin" : user?.role === "EMPLOYER" ? "/employer" : "/dashboard");

// After login or sign-up: students go back to the page they were trying to open, everyone else to their own home.
export const destination = (user, from) => (user?.role === "STUDENT" || user?.role === "CONTRIBUTOR" ? from ?? homePath(user) : homePath(user));