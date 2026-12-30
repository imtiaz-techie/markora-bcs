# Question data

| File | What it is |
| --- | --- |
| `MARKORA_BCS_50_MCQ_Dataset.csv` | The official assessment dataset. **Not included**: it was not available when this repository was built. Put it here and run `npm run db:import`. |
| `sample-bcs-50-mcq.csv` | 50 stand-in questions (10 subjects × 5) in the same column format, written for development. They are not the official dataset and have not been reviewed by a subject expert. |

`npm run db:import` uses the official file when it exists and the sample otherwise.
To swap the sample for the official file, run:

```bash
npm run db:import -- data/MARKORA_BCS_50_MCQ_Dataset.csv --archive-missing
```

`--archive-missing` retires every imported question that is not in the new file.
