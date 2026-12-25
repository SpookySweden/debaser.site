# Reads a kernel trace (.etl) by Windows' own ProcessTrace and writes the few things held.cjs needs, 28 bytes each: kind, processor, time (100 ns since 1601), two numbers, four small ones.
param([string]$Etl, [string]$Out)
Add-Type -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Runtime.InteropServices;
public static class Held {
  delegate void Callback(IntPtr record);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern ulong OpenTraceW(IntPtr logfile);
  [DllImport("advapi32.dll")] static extern uint ProcessTrace(ulong[] handles, uint count, IntPtr from, IntPtr to);
  [DllImport("advapi32.dll")] static extern uint CloseTrace(ulong handle);
  static BinaryWriter w; static StringBuilder names = new StringBuilder(); static long n;
  static readonly Guid Thread = new Guid("3d6fa8d1-fe05-11d0-9dda-00c04fd7ba7c"), Process = new Guid("3d6fa8d0-fe05-11d0-9dda-00c04fd7ba7c"), Fault = new Guid("3d6fa8d3-fe05-11d0-9dda-00c04fd7ba7c"), Driver = new Guid("ce1dbfb4-137e-4da6-87b0-3f59aa102cbc"), Image = new Guid("2cb15d1d-5fc1-11d2-abe1-00a0c911f518");
  static void Put(int kind, int cpu, long t, uint a, uint b, int c, int d, int e, int f) { w.Write((ushort)kind); w.Write((ushort)cpu); w.Write(t); w.Write(a); w.Write(b); w.Write((sbyte)c); w.Write((sbyte)d); w.Write((sbyte)e); w.Write((sbyte)f); w.Write(0); n++; }
  static void On(IntPtr r) {
    int op = Marshal.ReadByte(r, 45), len = (ushort)Marshal.ReadInt16(r, 86), cpu = (ushort)Marshal.ReadInt16(r, 80); long t = Marshal.ReadInt64(r, 16); IntPtr d = Marshal.ReadIntPtr(r, 96);
    byte[] g = new byte[16]; Marshal.Copy(new IntPtr(r.ToInt64() + 24), g, 0, 16); Guid id = new Guid(g);
    if (id == Thread) {
      if (op == 36 && len >= 16) Put(1, cpu, t, (uint)Marshal.ReadInt32(d, 0), (uint)Marshal.ReadInt32(d, 4), (sbyte)Marshal.ReadByte(d, 12), (sbyte)Marshal.ReadByte(d, 14), (sbyte)Marshal.ReadByte(d, 8), (sbyte)Marshal.ReadByte(d, 9));
      else if (op == 50 && len >= 4) Put(2, cpu, t, (uint)Marshal.ReadInt32(d, 0), 0, 0, 0, 0, 0);
      else if ((op == 1 || op == 3) && len >= 8) Put(3, cpu, t, (uint)Marshal.ReadInt32(d, 0), (uint)Marshal.ReadInt32(d, 4), 0, 0, 0, 0);
      else if (op == 72 && len > 8) names.Append("T\t").Append((uint)Marshal.ReadInt32(d, 4)).Append('\t').Append(Marshal.PtrToStringUni(new IntPtr(d.ToInt64() + 8))).Append('\n');
    } else if (id == Driver && op >= 66 && op <= 69 && len >= 16) {
      // A driver's turn on a processor (interrupt or what it put off): no thread is changed for it. Said at its end: when it began by the machine's own counter, and whose code it was.
      w.Write((ushort)5); w.Write((ushort)cpu); w.Write(t); w.Write(Marshal.ReadInt64(d, 8)); w.Write(Marshal.ReadInt64(d, 0)); n++;
    } else if (id == Image && (op == 3 || op == 10) && len > 58 && Marshal.ReadInt64(d, 0) < 0) names.Append("I\t").Append((ulong)Marshal.ReadInt64(d, 0)).Append('\t').Append((ulong)Marshal.ReadInt64(d, 8)).Append('\t').Append(Path.GetFileName(Marshal.PtrToStringUni(new IntPtr(d.ToInt64() + 56)))).Append('\n');
    else if (id == Fault && op == 32 && len >= 32) Put(4, cpu, t, (uint)Marshal.ReadInt32(d, len - 8), (uint)Marshal.ReadInt32(d, len - 4), 0, 0, 0, 0);
    else if (id == Process && (op == 1 || op == 3) && len > 40) {
      byte[] all = new byte[len]; Marshal.Copy(d, all, 0, len); string s = Encoding.ASCII.GetString(all); uint pid = (uint)Marshal.ReadInt32(d, 8); string name = pid == 4 ? "System" : pid == 0 ? "Idle" : "?";
      int at = s.IndexOf(".exe", StringComparison.OrdinalIgnoreCase); if (at > 0) { int from = at; while (from > 0 && s[from - 1] > ' ' && s[from - 1] < (char)127 && s[from - 1] != '?') from--; name = s.Substring(from, at + 4 - from); }
      names.Append("P\t").Append(pid).Append('\t').Append(name).Append('\n');
    }
  }
  public static string Run(string etl, string file) {
    w = new BinaryWriter(new BufferedStream(File.Create(file), 1 << 20));
    IntPtr p = Marshal.AllocHGlobal(448); for (int k = 0; k < 448; k++) Marshal.WriteByte(p, k, 0);
    Callback c = On; Marshal.WriteIntPtr(p, 0, Marshal.StringToHGlobalUni(etl)); Marshal.WriteInt32(p, 28, 0x10000000); Marshal.WriteIntPtr(p, 424, Marshal.GetFunctionPointerForDelegate(c));
    ulong h = OpenTraceW(p); if (h == ulong.MaxValue) return "not opened: " + Marshal.GetLastWin32Error();
    uint lost = 0, said = ProcessTrace(new ulong[] { h }, 1, IntPtr.Zero, IntPtr.Zero); lost = (uint)Marshal.ReadInt32(p, 120 + 48); CloseTrace(h); GC.KeepAlive(c);
    w.Close(); File.WriteAllText(file + ".names", names.ToString(), Encoding.UTF8);
    File.WriteAllText(file + ".freq", Marshal.ReadInt64(p, 376).ToString()); return "read " + said + ", kept " + n + ", lost " + lost;
  }
}
'@
[Held]::Run($Etl, $Out)
