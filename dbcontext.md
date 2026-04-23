there is 1.users collection which keeps all the settings which a user posses, 2. sportbets which keeps track of all the active/running bets, 3. sportsettlebets which keeps track of all the settled bets/invalid/void, each record posses the sportId, marketId, eventId, userId, marketType, bettingType, selectionId, odds, stake, pl, status, createdAt, updatedAt (pl is not included in sportbets collection, only in sportsettlebets). 3 resultTransaction collection has a aggregated pl collected of a single user over a single market.
4. the heiracrchy of betting is like this ---> sport -> league -> event -> market -> bet. 
5.Transaction collection used to keep track for withdrawal/deposit/settlment of user. 

now based on prd.md file we have to make some functionality like how much pl one user is getting generated over a single market, how much pl one user is getting generated over a single event, how much pl one user is getting generated over a single league, how much pl one user is getting generated over a single sport, how much pl one user is getting generated over a single user, how much pl one user is getting generated over a single day, how much pl one user is getting generated over a single week, how much pl one user is getting generated over a single month, how much pl one user is getting generated over a single year. and for this  i have taken all the production data in the local database and it connected already.  now we have to make a api which will give us the pl of a user over a single market, event, league, sport, user, day, week, month, year. and for this we have to use the data from the production database. but this should not get recalculated at every hit of the api. this should pre computed and stored in a collection and when the api is hit it should return the data from the collection and should be regularly updated. and not only just the pl, the betcount,number of bets of lay and back in market,event,league,sport,,  stake, profit, liability, betfairCost, layerCost, platformNet should also be pre computed and stored in the collection and should be regularly updated. 

other thing is we have different sort of markets like for exchange we have odds and line markets, for fancy we have fancy markets,
below is a fancy sample record
{
  "_id": {
    "$oid": "69902ea06c225e468365508e"
  },
  "sportId": {
    "$oid": "6617d107b0edb1c713e706d7"
  },
  "leagueId": {
    "$oid": "67a0a44ad679a732b32713c1"
  },
  "eventId": {
    "$oid": "698dcd3bea46dfce5f40d136"
  },
  "marketId": {
    "$oid": "699020515738d466b0e6d8e8"
  },
  "userId": {
    "$oid": "66bb6041ffac4f9f08026947"
  },
  "marketType": "fancy",
  "selection": "10 Over Odd Run Bhav OMA",
  "selectionType": "back",
  "selectionId": "5007665",
  "odds": 1,
  "stake": 145,
  "liability": 145,
  "pl": 140.65,
  "oddsSize": 97,
  "currency": {
    "code": "INR",
    "value": "1"
  },
  "status": "2",
  "commissionStatus": "1",
  "complete": false,
  "isBonus": false,
  "fancyTypeCode": "28",
  "isHorseRace": false,
  "ip_address": {
    "system_ip": "18.134.19.215",
    "browser_ip": "18.134.19.215"
  },
  "createdAt": {
    "$date": "2026-02-14T07:12:14.459Z"
  },
  "updatedAt": {
    "$date": "2026-02-14T07:12:14.459Z"
  },
  "__v": 0
}
in here and for bookmaker you do not have bettingType but for marketType exchnage we have bettingType which have values like "ODDS" and "LINE"
 and every record contain a filed like selection type which shows if user has done back or lay bet.



 so before moving with real time analysis first we have to make a anatyic system for our old and historic data then we will verify if this is correct or not and after that only we will move forward for upcoming/real time updation of the data

 

===========================================question's soltion=======================



