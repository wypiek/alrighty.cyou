import { me } from "@/server/session";
import { Bar } from "@/site/Brand";

export const metadata = { title: "Privacy | alrighty.cyou" };
export default async function Page() {
  return (
    <>
      <Bar signedIn={!!(await me())} />
      <main className="page prose">
        <h1 className="flared">What we keep</h1>
        <h2>If you have a page</h2>
        <p>Your name, a scrambled copy of your password, what you put on your page, and the files, pastes and templates you save. We don’t ask for an email address. We also keep the browser name and dates for each place you’re signed in, so you can see them and sign them out.</p>
        <h2>If you visit a page</h2>
        <p>Pages count views and link clicks by day, along with the kind of device, the country and the site you came from. To count each person once a day, your address and browser are mixed with a random value that is replaced every day. The address itself isn’t saved.</p>
        <h2>Cookies</h2>
        <p>One cookie, and only if you sign in. It keeps you signed in for 28 days after you were last here. There’s no advertising and no tracking script.</p>
        <h2>Things from other sites</h2>
        <p>Some pages show players from Spotify, Apple Music, SoundCloud, YouTube or Twitch. Those load from those companies, under their own rules. Live cards such as Discord, Steam or weather are fetched by our server, though their pictures may load from the original site.</p>
        <h2>Leaving</h2>
        <p>You can download everything we hold, or delete your account, from your account page. Deleting removes your page, files, pastes, templates and numbers straight away.</p>
      </main>
    </>
  );
}
