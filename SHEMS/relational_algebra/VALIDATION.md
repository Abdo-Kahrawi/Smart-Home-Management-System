# Query execution checklist

| Query | Description | Expected rows | Execution evidence |
|---|---|---:|---|
| Q01 | Retrieve all active users | 7 | [Verified tree](query_trees/Q01.webp) |
| Q02 | Retrieve active users and their roles in each home | 9 | [Verified tree](query_trees/Q02.webp) |
| Q03 | Retrieve permissions assigned to each role | 15 | [Verified tree](query_trees/Q03.webp) |
| Q04 | Find roles that have both device viewing and control permissions | 2 | [Verified tree](query_trees/Q04.webp) |
| Q05 | Retrieve active access grants and their users | 4 | [Verified tree](query_trees/Q05.webp) |
| Q06 | Retrieve homes and their cities | 4 | [Verified tree](query_trees/Q06.webp) |
| Q07 | Retrieve the rooms and floor assigned to each zone | 11 | [Verified tree](query_trees/Q07.webp) |
| Q08 | Find rooms with no registered devices | 2 | [Verified tree](query_trees/Q08.webp) |
| Q09 | Find online controllable devices with their types and rated power | 12 | [Verified tree](query_trees/Q09.webp) |
| Q10 | List all devices with their rooms, including devices without rooms | 20 | [Verified tree](query_trees/Q10.webp) |
| Q11 | Find devices needing attention: faulty or scheduled for maintenance | 2 | [Verified tree](query_trees/Q11.webp) |
| Q12 | Find devices with compatible latest firmware different from the installed version | 11 | [Verified tree](query_trees/Q12.webp) |
| Q13 | Rank devices by recorded energy consumption | 16 | [Verified tree](query_trees/Q13.webp) |
| Q14 | Calculate total recorded device energy consumption per home | 3 | [Verified tree](query_trees/Q14.webp) |
| Q15 | Calculate observed cumulative-meter consumption and peak demand per meter | 3 | [Verified tree](query_trees/Q15.webp) |
| Q16 | Summarize usage-session energy and estimated costs by device | 14 | [Verified tree](query_trees/Q16.webp) |
| Q17 | Find devices ON and with an interval above 0.5 kWh on 20 December | 5 | [Verified tree](query_trees/Q17.webp) |
| Q18 | Retrieve active automation rules and their target device actions | 4 | [Verified tree](query_trees/Q18.webp) |
| Q19 | Retrieve triggers and linked actions for active rules | 4 | [Verified tree](query_trees/Q19.webp) |
| Q20 | Count automation rules per home by status | 3 | [Verified tree](query_trees/Q20.webp) |
| Q21 | Retrieve active schedules with their scenes and configured weekdays | 14 | [Verified tree](query_trees/Q21.webp) |
| Q22 | Retrieve scene actions and target devices in execution order | 7 | [Verified tree](query_trees/Q22.webp) |
| Q23 | Retrieve unresolved high and critical alerts with their home | 3 | [Verified tree](query_trees/Q23.webp) |
| Q24 | Retrieve sent notifications awaiting a read status | 3 | [Verified tree](query_trees/Q24.webp) |
| Q25 | Retrieve bill details, provider, plan and calculated invoice total | 6 | [Verified tree](query_trees/Q25.webp) |
| Q26 | Calculate successful payments and outstanding balance for every bill | 6 | [Verified tree](query_trees/Q26.webp) |
| Q27 | List providers and their tariff plans and rates | 4 | [Verified tree](query_trees/Q27.webp) |
| Q28 | Find billing periods that have no issued energy bill | 1 | [Verified tree](query_trees/Q28.webp) |
| Q29 | Show energy sources, linked inverters and storage units on the same inverter | 3 | [Verified tree](query_trees/Q29.webp) |
| Q30 | Calculate recorded generation, storage, discharge and grid feed per inverter | 2 | [Verified tree](query_trees/Q30.webp) |
| Q31 | Retrieve failed or pending device commands | 3 | [Verified tree](query_trees/Q31.webp) |
| Q32 | Retrieve disconnected connection records | 5 | [Verified tree](query_trees/Q32.webp) |
| Q33 | Retrieve failed and pending firmware update attempts | 2 | [Verified tree](query_trees/Q33.webp) |
| Q34 | Show failed audit actions or actions performed by automation | 2 | [Verified tree](query_trees/Q34.webp) |
| Q35 | List open system events with optional devices | 2 | [Verified tree](query_trees/Q35.webp) |
| Q36 | List device-specific active monitoring thresholds | 4 | [Verified tree](query_trees/Q36.webp) |

The 36 linked query trees confirm execution and row count. The full result values were calculated independently; the screenshots are trees, not complete result tables.

# Optimization evidence

| Optimization | Before | After | Result rows |
|---|---|---|---:|
| OPT01 (Q02) | [Before](optimization/OPT01_Q02_before.webp) | [After](optimization/OPT01_Q02_after.webp) | 9 |
| OPT02 (Q06) | [Before](optimization/OPT02_Q06_before.webp) | [After](optimization/OPT02_Q06_after.webp) | 4 |
| OPT03 (Q09) | [Before](optimization/OPT03_Q09_before.webp) | [After](optimization/OPT03_Q09_after.webp) | 12 |
| OPT04 (Q14) | [Before](optimization/OPT04_Q14_before.webp) | [After](optimization/OPT04_Q14_after.webp) | 3 |
| OPT05 (Q19) | [Before](optimization/OPT05_Q19_before.webp) | [After](optimization/OPT05_Q19_after.webp) | 4 |
