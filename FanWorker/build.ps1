docker build -f FanWorker/Dockerfile -t fanworker:latest .

docker tag fanworker:latest otherdomain.ru:5000/fanworker:latest

docker push otherdomain.ru:5000/fanworker:latest


docker build -f FanStationWifi.WebApi/Dockerfile -t fanstation_api:latest .

docker tag fanstation_api:latest otherdomain.ru:5000/fanstation_api:latest

docker push otherdomain.ru:5000/fanstation_api:latest



