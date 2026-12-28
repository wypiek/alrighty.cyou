// Gives out the badges nobody can make themselves. Run it through ./admin.sh, on the server.
import { again, find, isAdmin, people, SERVER as BY, setRole, suspend, verify } from "../src/server/admin.ts";
import { Oops, type User } from "../src/server/store.ts";

const HELP = `Usage: ./admin.sh <command> <name>

  owner <name>         Owner badge and the admin panel, with power over staff and developers
  verify <name>        Verified badge
  staff <name>         Staff badge and the admin panel
  developer <name>     Developer badge and the admin panel

  unowner <name>       take Owner away
  unverify <name>      take Verified away
  unstaff <name>       take Staff away
  undeveloper <name>   take Developer away

  unsuspend <name>     lift a suspension
  show <name>          what an account has
  list                 everyone with one of these badges`;

const DO: Record<string, (u: User) => void> = {
  verify: (u) => verify(BY, u, true), unverify: (u) => verify(BY, u, false),
  owner: (u) => setRole(BY, u, "owner", true), unowner: (u) => setRole(BY, u, "owner", false),
  unsuspend: (u) => { if (u.suspended !== null) suspend(BY, u, null); },
  staff: (u) => setRole(BY, u, "staff", true), unstaff: (u) => setRole(BY, u, "staff", false),
  developer: (u) => setRole(BY, u, "developer", true), undeveloper: (u) => setRole(BY, u, "developer", false),
  show: () => {},
};
const line = (u: Pick<User, "handle"> & { [k in "owner" | "verified" | "staff" | "developer"]: unknown }) =>
  `${u.handle}: ${[u.owner && "Owner", u.verified && "Verified", u.staff && "Staff", u.developer && "Developer"].filter(Boolean).join(", ") || "no site badges"}`;

const [command = "", name = ""] = process.argv.slice(2);
try {
  if (command === "list") {
    const all = new Map([...people("", "team").people, ...people("", "verified").people].map((p) => [p.id, p]));
    console.log([...all.values()].map(line).join("\n") || "Nobody yet.");
  } else if (Object.hasOwn(DO, command) && name) {
    const u = find(name);
    DO[command](u);
    const now = again(u);
    console.log(line(now) + (now.suspended !== null ? "\nSuspended." : "") + (isAdmin(now) ? "\nCan open the admin panel at /dash/admin." : ""));
    if (isAdmin(now) && !now.totp) console.log("Two-step sign-in is off on this account. Turn it on under Account: anyone with the password gets the panel.");
  } else {
    console.log(HELP);
    process.exitCode = command && command !== "help" ? 1 : 0;
  }
} catch (e) {
  if (!(e instanceof Oops)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
