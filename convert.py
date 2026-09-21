import csv
import json
from chess import Board

input_file = "lichess_db_puzzle.csv"
output_file = "puzzles.json"

puzzles = []

with open(input_file, newline='', encoding='utf-8-sig') as csvfile:

    reader = csv.DictReader(csvfile, delimiter=';')

    for row in reader:

        themes = row["Themes"]

        if (
            "mateIn1" in themes or
            "mateIn2" in themes or
            "mateIn3" in themes or
            "fork" in themes or
            "pin" in themes or
            "skewer" in themes or
            "discoveredAttack" in themes or
            "hangingPiece" in themes or
            "trappedPiece" in themes or
            "sacrifice" in themes or
            "deflection" in themes or
            "interference" in themes or
            "clearance" in themes or
            "xRayAttack" in themes or
            "doubleCheck" in themes
        ):

            fen = row["FEN"]
            moves = row["Moves"].split()
            board = Board(fen)
            board.push_uci(moves[0])
            remaining_moves = moves[1:]

            puzzles.append({
                "fen": board.fen(),
                "moves": remaining_moves,
                "theme": themes,
                "rating": row["Rating"]
            })

        if len(puzzles) >= 50000:
            break

with open(output_file, "w", encoding='utf-8') as jsonfile:
    json.dump(puzzles, jsonfile, indent=2)

print("Hotovo!")
print("Počet puzzle:", len(puzzles))