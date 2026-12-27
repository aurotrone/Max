export const SYSTEM_LAUNCH_DAEMON_DIR = "/Library/LaunchDaemons";

export const systemLaunchDaemonShellProbe = `max_system_launchd_conflict=""
max_system_launchd_detail=""
max_system_launchd_target="system/$max_system_launchd_label"
max_system_launchd_dir="${SYSTEM_LAUNCH_DAEMON_DIR}"
max_query_system_launchd() {
  max_system_launchd_probe=$(launchctl print "$max_system_launchd_target" 2>&1)
  max_system_launchd_probe_status=$?
  if [ "$max_system_launchd_probe_status" -eq 0 ]; then
    max_system_launchd_conflict="$max_system_launchd_target"
    max_system_launchd_detail="loaded system LaunchDaemon $max_system_launchd_target"
  elif [ "$max_system_launchd_probe_status" -eq 126 ] || [ "$max_system_launchd_probe_status" -eq 127 ] || [ "$max_system_launchd_probe_status" -gt 128 ] ||
       ! printf '%s' "$max_system_launchd_probe" | /usr/bin/grep -Eiq 'could not find service|no such process|not found'; then
    max_system_launchd_conflict="$max_system_launchd_target"
    max_system_launchd_detail="could not verify $max_system_launchd_target (exit $max_system_launchd_probe_status): $max_system_launchd_probe"
  fi
}
max_query_system_launchd
if [ -z "$max_system_launchd_conflict" ]; then
  if [ ! -e "$max_system_launchd_dir" ]; then
    :
  elif [ ! -r "$max_system_launchd_dir" ] || [ ! -x "$max_system_launchd_dir" ]; then
    max_system_launchd_conflict="$max_system_launchd_dir"
    max_system_launchd_detail="could not inspect $max_system_launchd_dir"
  else
    max_system_launchd_entries=""
    if max_system_launchd_entries=$(/usr/bin/mktemp "\${TMPDIR:-/tmp}/max-launchd-scan.XXXXXX" 2>&1); then
      if /usr/bin/find "$max_system_launchd_dir" -mindepth 1 -maxdepth 1 -name '*.plist' -print0 >"$max_system_launchd_entries"; then
        while IFS= read -r -d '' max_system_launchd_plist; do
          if [ ! -r "$max_system_launchd_plist" ]; then
            continue
          fi
          if [ ! -f "$max_system_launchd_plist" ]; then
            max_system_launchd_conflict="$max_system_launchd_plist"
            max_system_launchd_detail="not a regular system LaunchDaemon plist: $max_system_launchd_plist"
            break
          fi
          if max_system_launchd_plist_label=$(/usr/bin/plutil -extract Label raw -expect string -n -o - -- "$max_system_launchd_plist" 2>&1; max_system_launchd_parse_status=$?; printf '.'; exit "$max_system_launchd_parse_status"); then
            max_system_launchd_plist_label=\${max_system_launchd_plist_label%.}
            if [ "$max_system_launchd_plist_label" != "$max_system_launchd_label" ]; then
              continue
            fi
            max_system_launchd_conflict="$max_system_launchd_plist"
            max_system_launchd_detail="installed same-label system LaunchDaemon plist $max_system_launchd_plist"
            break
          elif [ "$?" -eq 1 ] && /usr/bin/plutil -lint -- "$max_system_launchd_plist" >/dev/null 2>&1; then
            continue
          else
            max_system_launchd_snapshot=$(/usr/bin/mktemp "\${TMPDIR:-/tmp}/max-launchd-plist.XXXXXX")
            if [ -n "$max_system_launchd_snapshot" ]; then
              /usr/bin/perl -e '
use strict;
use Fcntl qw(O_RDONLY O_NONBLOCK);
use Errno qw(EACCES EPERM ENOENT ENOTDIR);
sub read_failed {
  my $code = 0 + $!;
  exit(($code == EACCES || $code == EPERM) ? 77 :
       ($code == ENOENT || $code == ENOTDIR) ? 66 : 74);
}
$SIG{ALRM} = sub { exit 74; };
alarm 5;
sysopen(my $file, $ARGV[0], O_RDONLY | O_NONBLOCK) or read_failed();
-f $file or exit 74;
binmode $file;
binmode STDOUT;
my $total = 0;
while (1) {
  my $count = sysread($file, my $bytes, 65536);
  defined($count) or read_failed();
  last if !$count;
  $total += $count;
  $total <= 1048576 or exit 75;
  print STDOUT $bytes or exit 74;
}
close($file) or read_failed();
close(STDOUT) or exit 74;
' "$max_system_launchd_plist" >"$max_system_launchd_snapshot" 2>/dev/null
              max_system_launchd_read_status=$?
              if [ "$max_system_launchd_read_status" -eq 77 ] || [ "$max_system_launchd_read_status" -eq 66 ]; then
                /bin/rm -f "$max_system_launchd_snapshot"
                continue
              elif [ "$max_system_launchd_read_status" -eq 0 ]; then
                if max_system_launchd_plist_label=$(/usr/bin/plutil -extract Label raw -expect string -n -o - -- - <"$max_system_launchd_snapshot" 2>/dev/null; max_system_launchd_parse_status=$?; printf '.'; exit "$max_system_launchd_parse_status"); then
                  max_system_launchd_plist_label=\${max_system_launchd_plist_label%.}
                  /bin/rm -f "$max_system_launchd_snapshot"
                  if [ "$max_system_launchd_plist_label" != "$max_system_launchd_label" ]; then
                    continue
                  fi
                  max_system_launchd_conflict="$max_system_launchd_plist"
                  max_system_launchd_detail="installed same-label system LaunchDaemon plist $max_system_launchd_plist"
                  break
                elif [ "$?" -eq 1 ] && /usr/bin/plutil -lint -- - <"$max_system_launchd_snapshot" >/dev/null 2>&1; then
                  /bin/rm -f "$max_system_launchd_snapshot"
                  continue
                fi
              fi
              /bin/rm -f "$max_system_launchd_snapshot"
            fi
            max_system_launchd_conflict="$max_system_launchd_plist"
            max_system_launchd_detail="could not inspect system LaunchDaemon plist $max_system_launchd_plist: $max_system_launchd_plist_label"
            break
          fi
        done <"$max_system_launchd_entries"
      else
        max_system_launchd_conflict="$max_system_launchd_dir"
        max_system_launchd_detail="could not enumerate $max_system_launchd_dir"
      fi
      /bin/rm -f "$max_system_launchd_entries"
    else
      max_system_launchd_conflict="$max_system_launchd_dir"
      max_system_launchd_detail="could not create a secure system LaunchDaemon scan snapshot: $max_system_launchd_entries"
    fi
  fi
fi
`;
