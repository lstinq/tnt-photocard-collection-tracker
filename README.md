# tnt-photocard-collection-tracker

Open `index.html` in a browser to view the profile and Home pages. Use the plus
button in the bias gallery to select or change your favorite TNT members, and
use Edit profile to update your name, username, bio, or profile picture (up to
2 MB).

Profile details, bias selections, and the profile visibility preference are
saved in the current browser's local storage and do not sync across devices.
Profile visibility is only a preference: profiles are not shared and profile
privacy controls are not enforced. Collection tracking is not available yet.

The Photocards tab contains three example Song Yaxuan cards. Album, era, and
type values are placeholders. Search, filters, and sorting work on these examples;
clear filters also clears the search but keeps the selected sort order.

## Wishlist setup

The wishlist uses Supabase email/password accounts and stores entries per user.
To enable it:

1. Create a Supabase project and run `supabase-setup.sql` in its SQL editor.
   The policies allow authenticated users to read, add, and delete only their
   own wishlist entries. Use a project without other policies granting broader
   access to these tables.
2. Enable email authentication in Supabase. Configure the site's URL and any
   required redirect URLs in Supabase Auth; email confirmation may be required.
3. For a deployed site, put the project URL and its **publishable** key or
   legacy **anon** key in `supabase-config.js` so every visitor uses the same
   project. Never put a secret or service-role key in the browser. Alternatively,
   leave the file blank and enter the public settings on the Wishlist page for
   browser-local setup.
4. Serve this folder over HTTP (for example, `python3 -m http.server 8000`)
   and open the site.
5. Create an account or sign in, then add cards from their Photocards detail
   view. The Wishlist page, Home, and Profile show the same account's count.
   Sign out when using a shared device.

The setup uses the pinned Supabase JavaScript client from jsDelivr and requires
an internet connection. Connection settings and the Supabase session are held
in the browser; wishlist entries are stored in Supabase. The catalog is shared
static site data, not user data. When adding a catalog card to `main.js`, add
its ID to `photocard_catalog` in Supabase as well so it can be wishlisted.