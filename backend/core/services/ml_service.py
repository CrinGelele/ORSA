def predict_redshift(images: list):
    """
    images: список путей к изображениям + фильтры
    """

    # пример структуры:
    # [
    #   {"path": "...", "filter": "g"},
    #   {"path": "...", "filter": "r"}
    # ]

    import random

    return {
        "redshift": random.uniform(0.1, 1.5),
        "confidence": random.uniform(0.8, 0.99),
    }

def calculate_distance(redshift: float):
    # упрощённая формула (можно заменить позже)
    H0 = 70  # km/s/Mpc
    c = 299792  # km/s
    return (c * redshift) / H0