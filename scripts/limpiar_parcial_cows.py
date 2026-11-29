from pathlib import Path

import pandas as pd


data = Path(__file__).parents[1] / "data"
cows_path = data / "cows_pos.csv"


def main():
    df_cows = pd.read_csv(cows_path)

    # Filtrar por fecha 
    df_cows["time"] = pd.to_datetime(df_cows["time"])
    mask_date = (df_cows["time"] >= "2023-04-20 00:00:00+00:00") & (df_cows["time"] < "2023-04-26 00:00:00+00:00")
    df_limpio = df_cows[mask_date].copy()

    # Eliminar filas con location NaN
    loc_nan = df_limpio[df_limpio["location"].isna()].index
    df_limpio = df_limpio.drop(loc_nan)

    # Eliminar coordenadas invertidas (lat negativa y lon positiva)
    coords = df_limpio["location"].str.split("::", expand=True).astype(float)
    mask_invertidas = (coords[0] < 0) | (coords[1] > 0)
    df_limpio = df_limpio[~mask_invertidas]

    # Eliminar coordenadas a 0 o muy cercanas a 0
    mask_ceros = (coords[0].abs() < 1) | (coords[1].abs() < 1)
    df_limpio = df_limpio[~mask_ceros]

    df_limpio.to_csv(data / "cows_pos_limpio.csv", index=False)
    print("\nArchivo guardado correctamente.")


if __name__ == "__main__":
    main()