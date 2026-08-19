"""Backend API tests for Glam AI Try-On endpoints (live SerpApi prices + subcategory)."""
import os
import base64
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    # fallback to reading frontend .env
    with open('/app/frontend/.env') as f:
        for line in f:
            if line.startswith('REACT_APP_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip().rstrip('/')

API = f"{BASE_URL}/api"


def _b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode()


@pytest.fixture(scope='module')
def face_b64():
    return _b64('/tmp/face.jpg')


@pytest.fixture(scope='module')
def prod_b64():
    return _b64('/tmp/prod.jpg')


def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert 'message' in r.json()


def test_tryon_invalid_category(face_b64, prod_b64):
    r = requests.post(f"{API}/tryon", json={
        'category': 'shoes',
        'user_image': face_b64,
        'product_images': [prod_b64],
    }, timeout=30)
    assert r.status_code == 400


def test_tryon_empty_products(face_b64):
    r = requests.post(f"{API}/tryon", json={
        'category': 'makeup',
        'user_image': face_b64,
        'product_images': [],
    }, timeout=30)
    assert r.status_code == 400


def test_tryon_too_many_products(face_b64, prod_b64):
    r = requests.post(f"{API}/tryon", json={
        'category': 'makeup',
        'user_image': face_b64,
        'product_images': [prod_b64] * 6,
    }, timeout=30)
    assert r.status_code == 400


@pytest.fixture(scope='module')
def tryon_result(face_b64, prod_b64):
    r = requests.post(f"{API}/tryon", json={
        'category': 'makeup',
        'user_image': face_b64,
        'product_images': [prod_b64],
    }, timeout=180)
    assert r.status_code == 200, f"tryon failed: {r.status_code} {r.text[:400]}"
    return r.json()


def test_tryon_response_shape(tryon_result):
    d = tryon_result
    assert 'result_image' in d and d['result_image'].startswith('data:')
    assert 'skin_tone' in d and isinstance(d['skin_tone'], dict)
    assert 'label' in d['skin_tone']
    assert 'undertone' in d['skin_tone']
    assert 'description' in d['skin_tone']
    assert 'products' in d and len(d['products']) == 1


def test_tryon_product_fields(tryon_result):
    p = tryon_result['products'][0]
    assert p.get('name')
    assert 'type' in p  # subcategory auto-detected
    assert isinstance(p.get('match_percentage'), int)
    assert 40 <= p['match_percentage'] <= 99
    assert 'reason' in p
    assert p.get('image')  # echoes uploaded
    assert isinstance(p.get('prices'), list) and len(p['prices']) >= 1
    assert 'is_live' in p


def test_tryon_live_prices(tryon_result):
    p = tryon_result['products'][0]
    print(f"\nProduct name: {p['name']}")
    print(f"Subcategory (type): {p.get('type')}")
    print(f"is_live: {p['is_live']}")
    print(f"Prices: {p['prices']}")
    # At least verify structure of each offer
    for offer in p['prices']:
        assert 'retailer' in offer
        assert isinstance(offer.get('price'), int)
        assert 'url' in offer
    if p['is_live']:
        assert 1 <= len(p['prices']) <= 5
