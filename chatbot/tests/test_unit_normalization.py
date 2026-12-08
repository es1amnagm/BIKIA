import unittest

from barter_bot.composer import validate_reply
from barter_bot.listings_client import normalize_listing
from barter_bot.units import canon_unit, normalize_unit


class UnitNormalizationTests(unittest.TestCase):
    def test_mass_aliases_share_canonical_units(self):
        for label in ("kg", "كيلو", "كجم", "kilogram", "kilograms"):
            with self.subTest(label=label):
                self.assertEqual(canon_unit(label), "كجم")
        for label in ("ton", "طن", "tonne", "tonnes"):
            with self.subTest(label=label):
                self.assertEqual(canon_unit(label), "طن")

    def test_distinct_unit_categories_do_not_collapse(self):
        self.assertNotEqual(canon_unit("kg"), canon_unit("m3"))
        self.assertNotEqual(canon_unit("m2"), canon_unit("m3"))
        self.assertNotEqual(canon_unit("meter"), canon_unit("linear meter"))

    def test_unsupported_unit_is_not_normalized(self):
        self.assertIsNone(normalize_unit("gallon"))
        self.assertEqual(canon_unit("gallon"), "gallon")

    def test_listing_keeps_original_unit_for_display_but_compares_aliases(self):
        listing = normalize_listing({"id": "l1", "unit": "kg"}, wanted_unit="كيلو")
        self.assertEqual(listing.unit, "kg")
        self.assertFalse(listing.unit_mismatch)

    def test_composer_accepts_equivalent_arabic_and_english_units(self):
        for reply_unit in ("كيلو", "كجم", "kilogram", "kg"):
            with self.subTest(reply_unit=reply_unit):
                valid, reason = validate_reply(
                    f"الإعلان متاح بوحدة {reply_unit}.",
                    ["l1"],
                    [{"id": "l1", "unit": "kg"}],
                    {},
                )
                self.assertTrue(valid, reason)

    def test_composer_accepts_multiple_units_only_when_each_is_retrieved(self):
        rows = [{"id": "kg-row", "unit": "kg"}, {"id": "ton-row", "unit": "ton"}]
        valid, reason = validate_reply(
            "إعلان بالكيلو وإعلان بالطن.",
            ["kg-row", "ton-row"],
            rows,
            {},
        )
        self.assertTrue(valid, reason)

        valid, reason = validate_reply(
            "الإعلان بالكيلو وبالطن.",
            ["kg-row"],
            [rows[0]],
            {},
        )
        self.assertFalse(valid)
        self.assertIn("طن", reason)

    def test_composer_rejects_unsupported_quantity_unit(self):
        valid, reason = validate_reply(
            "الإعلان متاح بكمية 10 gallon.",
            ["l1"],
            [{"id": "l1", "unit": "kg", "quantity_available": 10}],
            {},
        )
        self.assertFalse(valid)
        self.assertIn("gallon", reason)

    def test_composer_does_not_treat_arabic_currency_suffix_as_a_quantity_unit(self):
        valid, reason = validate_reply(
            "السعر 500 جنيها للطن.",
            ["l1"],
            [{"id": "l1", "unit": "طن", "price": 500, "quantity_available": 500}],
            {},
        )
        self.assertTrue(valid, reason)


if __name__ == "__main__":
    unittest.main()
