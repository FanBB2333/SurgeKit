export const SAMPLE_CONF = `[General]
loglevel = notify
dns-server = system, 223.5.5.5, 1.1.1.1
skip-proxy = 127.0.0.1, 192.168.0.0/16, 10.0.0.0/8, localhost, *.local
bypass-system = true
ipv6 = false

[Proxy]
DIRECT = direct
REJECT = reject
HK-Node = ss, hk.example.com, 443, encrypt-method=aes-256-gcm, password=passw0rd
US-Node = vmess, us.example.com, 443, username=aaaa-bbbb, tls=true

[Proxy Group]
Proxy = select, HK-Node, US-Node, DIRECT
Auto = url-test, HK-Node, US-Node, url=http://www.gstatic.com/generate_204, interval=600
Streaming = select, US-Node, Proxy

[Rule]
DOMAIN-SUFFIX,apple.com,DIRECT
DOMAIN-SUFFIX,icloud.com,DIRECT
DOMAIN-KEYWORD,google,Proxy
DOMAIN-SUFFIX,netflix.com,Streaming
IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
GEOIP,CN,DIRECT
FINAL,Proxy
`;
