// Set the app icon and version info on the Windows exe without Wine (pure JS via resedit).
const path = require('path'), fs = require('fs');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const R = ResEdit.default || ResEdit;
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const data = fs.readFileSync(exe);
  const res = R.NtExecutableResource.from(R.NtExecutable.from(data, { ignoreCert: true }));
  const nt = R.NtExecutable.from(data, { ignoreCert: true });
  const rs = R.NtExecutableResource.from(nt);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'build', 'icon.ico')));
  const groups = R.Resource.IconGroupEntry.fromEntries(rs.entries);
  const gid = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
  R.Resource.IconGroupEntry.replaceIconsForResource(rs.entries, gid, lang, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(rs.entries)[0];
  if (vi) {
    vi.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'GMT World Clock', FileDescription: 'GMT World Clock by GM0OTB', CompanyName: 'GM0OTB', LegalCopyright: 'GM0OTB', OriginalFilename: 'GMT World Clock.exe', InternalName: 'GMT World Clock' });
    vi.setFileVersion(1, 0, 0, 0, 1033); vi.setProductVersion(1, 0, 0, 0, 1033);
    vi.outputToResourceEntries(rs.entries);
  }
  rs.outputResource(nt);
  fs.writeFileSync(exe, Buffer.from(nt.generate()));
  console.log('  • set icon & version info on', path.basename(exe));
};
