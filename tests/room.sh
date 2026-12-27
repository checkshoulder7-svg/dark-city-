#!/bin/bash
# A Wi-Fi without internet, with three phones on it that can only reach each other (ph_a, ph_b, ph_c), for room.py. Needs root and iproute2.
# room.sh up [FOLDER] | down | mobile PHONE (that phone keeps mobile data as its way out, the way Android does) | nomobile PHONE | serve PHONE FOLDER PORT
R="ip netns exec"; P="a:11 b:12 c:13"
mkdir -p /tmp/room
case $1 in
down) for p in $P; do ip netns pids ph_${p%:*} 2>/dev/null | xargs -r kill 2>/dev/null; ip netns del ph_${p%:*} 2>/dev/null; done; ip netns del wifi 2>/dev/null; ip netns del carrier 2>/dev/null; rm -f /tmp/room/chrome-?.sh;;
up) bash "$0" down; ip netns add wifi; ip -n wifi link add br0 type bridge; ip -n wifi addr add 192.168.77.1/24 dev br0; ip -n wifi link set br0 up; ip -n wifi link set lo up; ip netns add carrier; ip -n carrier link set lo up
  for p in $P; do n=${p%:*}; i=${p#*:}; ip netns add ph_$n; ip link add wlan0 netns ph_$n type veth peer name w$n netns wifi; ip -n wifi link set w$n master br0; ip -n wifi link set w$n up; ip -n ph_$n addr add 192.168.77.$i/24 dev wlan0; ip -n ph_$n link set lo up; ip -n ph_$n link set wlan0 up; ip -n ph_$n route add default via 192.168.77.1
    printf '#!/bin/bash\nexec ip netns exec ph_%s /usr/bin/google-chrome "$@"\n' $n > /tmp/room/chrome-$n.sh; chmod +x /tmp/room/chrome-$n.sh
    (cd "$(dirname "$0")/.."; setsid nohup $R ph_$n node tests/serve.mjs ${2:-out} 8123 >/tmp/room/serve-$n.log 2>&1 &); done; sleep 1;;
mobile) n=$2; i=$(printf '%d' "'$n"); ip link add rmnet0 netns ph_$n type veth peer name r$n netns carrier; ip -n carrier addr add 10.50.$i.1/24 dev r$n; ip -n carrier link set r$n up; ip -n ph_$n addr add 10.50.$i.2/24 dev rmnet0; ip -n ph_$n link set rmnet0 up
  # like Android: everything that isn't tied to one network goes by the table of the default one, which is mobile data as long as the Wi-Fi has no internet
  ip -n ph_$n route add default via 10.50.$i.1 dev rmnet0 table 200; ip -n ph_$n route add 10.50.$i.0/24 dev rmnet0 table 200; ip -n ph_$n route add 192.168.77.0/24 dev wlan0 table 100; ip -n ph_$n route add default via 192.168.77.1 dev wlan0 table 100
  ip -n ph_$n rule add pref 17000 oif wlan0 lookup 100; ip -n ph_$n rule add pref 31000 lookup 200; ip -n ph_$n rule del pref 32766 2>/dev/null; ip -n ph_$n route flush cache;;
nomobile) n=$2; ip -n ph_$n rule add pref 32766 lookup main 2>/dev/null; ip -n ph_$n rule del pref 31000; ip -n ph_$n rule del pref 17000; ip -n ph_$n link del rmnet0;;
serve) (cd "$(dirname "$0")/.."; setsid nohup $R ph_$2 node tests/serve.mjs $3 $4 >/tmp/room/serve-$2-$4.log 2>&1 &); sleep 1;;
esac
