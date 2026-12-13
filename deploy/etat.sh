#!/bin/sh
printf "client http   %s\n" "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/)"
printf "api           %s\n" "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/v1/health)"
printf "dev           %s\n" "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8001/login)"
printf "admin         %s\n" "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8002/login)"
printf "client https  %s\n" "$(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:9443/)"
printf "dev https     %s\n" "$(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:9444/login)"
printf "admin https   %s\n" "$(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:9445/login)"
printf "certificat    %s\n" "$(echo | openssl s_client -connect 127.0.0.1:9443 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)"
