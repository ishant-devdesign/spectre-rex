import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  defaultTeamRoster, publicTeamRoster, validateTeamRoster, validateTeamMember,
  teamHeading, teamNames, suggestTeamStats, MAX_TEAM_MEMBERS,
} from "../src/lib/team-model.ts";

test("fallback preserves exact three original public cards, seed artwork and stats", () => {
  const team = defaultTeamRoster();
  assert.equal(validateTeamRoster(team).ok, true);
  assert.deepEqual(team.map(({name, initials, seed, stats}) => ({name, initials, seed, stats})), [
    {name:"Ishant Kumar",initials:"IK",seed:777,stats:{ DESIGN:5,CODE:4,DRAGON:5 }},
    {name:"Amul",initials:"AM",seed:901,stats:{ DESIGN:3,CODE:5,DRAGON:3 }},
    {name:"Sushant",initials:"SU",seed:902,stats:{ DESIGN:3,CODE:5,DRAGON:4 }},
  ]);
  assert.equal(teamHeading(3), "Three humans.");
  team[0].stats.CODE = 0;
  assert.equal(defaultTeamRoster()[0].stats.CODE, 4);
});

test("one ordered active roster drives public names and count; hidden stays hidden including empty roster", () => {
  const [a,b,c] = defaultTeamRoster();
  const roster = [c, {...a,active:false}, b];
  const publicTeam = publicTeamRoster(roster);
  assert.deepEqual(publicTeam.map(member=>member.name), ["Sushant","Amul"]);
  assert.equal(Object.hasOwn(publicTeam[0],"active"), false);
  assert.equal(Object.hasOwn(publicTeam[0],"id"), false);
  assert.equal(teamNames(publicTeam),"Sushant · Amul");
  assert.equal(teamHeading(publicTeam.length),"Two humans.");
  assert.equal(teamHeading(1),"One human.");
  assert.equal(teamHeading(18),"18 humans.");
  assert.deepEqual(publicTeamRoster(roster.map(x=>({...x,active:false}))),[]);
  assert.deepEqual(publicTeamRoster([]),[]);
  assert.equal(teamNames([]),"Not listed");
});

test("validation normalizes known plain values; rejects injected fields, invalid glyph, stats, duplicate identifiers", () => {
  const [member] = defaultTeamRoster();
  assert.equal(validateTeamMember({...member, initials:" xy ", name:"  Name  "}).member.initials,"XY");
  assert.equal(validateTeamMember({...member, name:"  Name  "}).member.name,"Name");
  for (const invalid of [
    {...member, active:"false"},{...member, stats:{...member.stats,CODE:6}},
    {...member, stats:{...member.stats,DESIGN:2.3}},{...member,seed:-1},
    {...member,seed:2**31},{...member,initials:"A/B"},{...member,name:""},
    {...member,description:"<script>hello</script>"},{...member,role:"a\nb"},
    {...member,id:"__proto__"},{...member,privateEmail:"not public"},
    {...member,stats:{...member.stats,ADMIN:1}},
  ]) assert.equal(validateTeamMember(invalid).ok,false);
  assert.equal(validateTeamRoster([member,member]).ok,false);
  assert.equal(validateTeamRoster(Array(MAX_TEAM_MEMBERS + 1).fill(member)).ok,false);
  assert.deepEqual(publicTeamRoster([{...member,role:"<script>"}]),[]);
});

test("role-aware playful suggestions stay editable, bounded, and don't change stored seed stats", () => {
  assert.deepEqual(suggestTeamStats("Game Developer"),{DESIGN:3,CODE:5,DRAGON:4});
  assert.deepEqual(suggestTeamStats("Art Director"),{DESIGN:5,CODE:2,DRAGON:4});
  assert.deepEqual(suggestTeamStats("Lead Creative / Frontend"),{DESIGN:5,CODE:5,DRAGON:4});
  assert.equal(defaultTeamRoster()[0].stats.DRAGON,5);
});

test("migration seeds only when creating the table, uses stable IDs and locks client roles out", () => {
  const sql = readFileSync(new URL("../supabase/team-members.sql", import.meta.url), "utf8");
  assert.match(sql,/if to_regclass\('public\.team_members'\) is null then/);
  assert.match(sql,/enable row level security/);
  assert.match(sql,/revoke all on table public\.team_members from PUBLIC, anon, authenticated/);
  assert.doesNotMatch(sql,/rashi/i);
  for (const member of defaultTeamRoster()) {
    assert.ok(sql.includes(member.id));
    assert.ok(sql.includes(member.name));
    assert.ok(sql.includes(member.role));
    assert.ok(sql.includes(member.description));
    assert.ok(sql.includes(member.flavor.replaceAll("'","''")));
  }
});

test("image override URL accepts only the configured public media raster upload", async () => {
  const { validTeamImageUrl, validateTeamImageFile } = await import("../src/lib/team-model.ts");
  const root = "https://twfoqaulrwruoniuvhmx.supabase.co/storage/v1/object/public/media/uploads/2026-12/";
  for (const extension of ["jpg","jpeg","png","webp","avif","gif"])
    assert.equal(validTeamImageUrl(root + "abc-portrait." + extension), true);
  for (const invalid of [
    root + "profile.svg", root + "profile.html", root + "profile.webp?token=private", root + "profile.webp#preview",
    root + "../profile.webp", root + "%2e%2e/profile.webp", root + "profile%20image.webp",
    root.replace("https:", "http:") + "profile.webp",
    root.replace(".supabase.co", ".supabase.co.evil.example") + "profile.webp",
    root.replace("public/media", "sign/media") + "profile.webp", root.replace("public/media", "public/other") + "profile.webp",
    root.replace("https://", "https://user:pass@") + "profile.webp",
    root.replace("https://", "https://user@") + "profile.webp",
    "/assets/photo.webp", "data:image/png;base64,abc", "https://example.com/photo.webp",
  ]) assert.equal(validTeamImageUrl(invalid), false, invalid);
  assert.equal(validTeamImageUrl(root.replace("twfoqaulrwruoniuvhmx.supabase.co","newproject.supabase.co") + "profile.webp", "https://newproject.supabase.co"), true);
  assert.equal(validateTeamImageFile({name:"my-image.JPG", type:"image/jpeg"}), null);
  assert.ok(validateTeamImageFile({name:"image.svg", type:"image/svg+xml"}));
  assert.ok(validateTeamImageFile({name:"image.html", type:"image/png"}));
  assert.ok(validateTeamImageFile({name:"image.jpeg", type:"image/png"}));
});

test("image and alt must be a pair; invalid stored images fall back without exposing hidden profiles", () => {
  const [a,b,c] = defaultTeamRoster();
  const imageUrl = "https://twfoqaulrwruoniuvhmx.supabase.co/storage/v1/object/public/media/uploads/2026-12/abc-portrait.webp";
  const override = {...a, imageUrl, imageAlt:"A studio portrait"};
  assert.equal(validateTeamMember(override).ok, true);
  assert.equal(validateTeamMember({...override, imageAlt:""}).ok,false);
  assert.equal(validateTeamMember({...override, imageAlt:"<script>bad</script>"}).ok,false);
  assert.equal(validateTeamMember({...override, imageAlt:"a".repeat(161)}).ok,false);
  assert.equal(validateTeamMember({...override, imageUrl:null}).ok,false);
  assert.equal(validateTeamMember({...override, imageUrl:null, imageAlt:null}).ok,true);
  const team = publicTeamRoster([override,{...b,imageUrl:"https://evil.example/x.png",imageAlt:"bad"}, {...c,active:false,imageUrl,imageAlt:"hidden"}]);
  assert.deepEqual(team.map(x=>x.name),["Ishant Kumar","Amul"]);
  assert.equal(team[0].imageUrl,imageUrl);
  assert.equal(team[0].imageAlt,"A studio portrait");
  assert.equal(Object.hasOwn(team[1],"imageUrl"),false);
  assert.equal(team[1].seed,901);
  assert.equal(Object.hasOwn(publicTeamRoster(defaultTeamRoster())[0],"imageUrl"),false);
});

test("optional image migration adds columns without editing, re-seeding or deleting roster rows", () => {
  const sql = readFileSync(new URL("../supabase/team-member-images.sql", import.meta.url), "utf8");
  assert.match(sql,/add column if not exists image_url text/i);
  assert.match(sql,/add column if not exists image_alt text/i);
  assert.match(sql,/image_url is null and image_alt is null/i);
  assert.doesNotMatch(sql,/\b(insert|delete|update)\s+(?:into|from|public\.)/i);
});
