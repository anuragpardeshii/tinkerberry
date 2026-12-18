package shop

import (
	"errors"
	"net/mail"
	"regexp"
	"strings"
	"time"
)

var ErrConflict = errors.New("this item changed; refresh and try again")
var ErrStock = errors.New("one or more items are no longer available in that quantity")
var ErrNotFound = errors.New("not found")

type ProductData struct {
	Name        string   `json:"name" bson:"name"`
	Slug        string   `json:"slug" bson:"slug"`
	SKU         string   `json:"sku" bson:"sku"`
	Category    string   `json:"category" bson:"category"`
	Tagline     string   `json:"tagline" bson:"tagline"`
	Description string   `json:"description" bson:"description"`
	Price       int64    `json:"price" bson:"price"`
	MRP         int64    `json:"mrp" bson:"mrp"`
	AgeMin      int      `json:"ageMin" bson:"ageMin"`
	AgeMax      int      `json:"ageMax" bson:"ageMax"`
	Minutes     int      `json:"minutes" bson:"minutes"`
	Help        string   `json:"help" bson:"help"`
	Image       string   `json:"image" bson:"image"`
	Color       string   `json:"color" bson:"color"`
	Badge       string   `json:"badge" bson:"badge"`
	Skills      []string `json:"skills" bson:"skills"`
	Contents    []string `json:"contents" bson:"contents"`
	Steps       []string `json:"steps" bson:"steps"`
	Warning     string   `json:"warning" bson:"warning"`
	Materials   string   `json:"materials" bson:"materials"`
	Featured    bool     `json:"featured" bson:"featured"`
}
type Product struct {
	ID          string `json:"id" bson:"_id"`
	ProductData `bson:",inline"`
	Stock       int          `json:"stock" bson:"stock"`
	Status      string       `json:"status" bson:"status"`
	Revision    int          `json:"revision" bson:"revision"`
	Live        *ProductData `json:"-" bson:"live,omitempty"`
	UpdatedAt   time.Time    `json:"updatedAt" bson:"updatedAt"`
}
type ProductInput struct {
	ProductData `bson:",inline"`
	Stock       int `json:"stock"`
	Revision    int `json:"revision"`
}

type validationError string

func (e validationError) Error() string { return string(e) }
func invalid(message string) error      { return validationError(message) }

var imagePattern = regexp.MustCompile(`^(/art/(world|wild|rocket|garden|paint|town|ocean|gift)\.svg|/uploads/[0-9a-f]{32}\.jpg)$`)
var slugPattern = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
var colorPattern = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

func ValidateProduct(p ProductInput, publishing bool) error {
	if len(strings.TrimSpace(p.Name)) < 3 || len(p.Name) > 100 {
		return invalid("give your product a name between 3 and 100 characters")
	}
	if !slugPattern.MatchString(p.Slug) || len(p.Slug) > 100 {
		return invalid("URL must use lowercase letters, numbers and hyphens")
	}
	if len(p.SKU) < 2 || len(p.SKU) > 40 {
		return invalid("SKU must be 2–40 characters")
	}
	if p.Price < 0 || p.Price > 10000000 || p.MRP < p.Price || p.MRP > 10000000 {
		return invalid("prices must be valid; MRP cannot be lower than the selling price")
	}
	if p.Stock < 0 || p.Stock > 100000 {
		return invalid("stock must be between 0 and 100,000")
	}
	if p.AgeMin < 0 || p.AgeMax < p.AgeMin || p.AgeMax > 216 {
		return invalid("check your minimum and maximum ages (in months)")
	}
	if len(p.Description) > 5000 || len(p.Tagline) > 160 || len(p.Warning) > 1000 || len(p.Materials) > 500 || len(p.Help) > 160 || len(p.Badge) > 60 || p.Minutes < 0 || p.Minutes > 1440 {
		return invalid("one or more product fields exceeds its allowed length")
	}
	if len(p.Contents) > 30 || len(p.Steps) > 10 || len(p.Skills) > 10 {
		return invalid("please shorten the contents, steps or skills list")
	}
	for _, list := range [][]string{p.Contents, p.Steps, p.Skills} {
		for _, s := range list {
			if len(s) > 300 {
				return invalid("list entries must be under 300 characters")
			}
		}
	}
	if p.Color != "" && !colorPattern.MatchString(p.Color) {
		return invalid("choose a valid hex background colour")
	}
	if p.Image != "" && !imagePattern.MatchString(p.Image) {
		return invalid("use an uploaded image or a supplied illustration")
	}
	if strings.Contains(p.Image, "..") || strings.ContainsAny(p.Image, "<>\"\\") {
		return invalid("invalid image path")
	}
	switch p.Category {
	case "Art & craft", "Little explorers", "Build & discover", "Early learners", "Gift boxes":
	default:
		return invalid("choose a product collection")
	}
	if publishing && (p.Price == 0 || p.Image == "" || len(p.Description) < 20 || p.Warning == "" || len(p.Contents) == 0 || len(p.Steps) == 0 || p.Materials == "") {
		return invalid("before publishing, add a price, image, description, contents, play steps, materials and safety guidance")
	}
	return nil
}

type Customer struct {
	Name    string `json:"name" bson:"name"`
	Email   string `json:"email" bson:"email"`
	Phone   string `json:"phone" bson:"phone"`
	Address string `json:"address" bson:"address"`
	City    string `json:"city" bson:"city"`
	Pincode string `json:"pincode" bson:"pincode"`
}
type CartLine struct {
	ProductID string `json:"productId"`
	Quantity  int    `json:"quantity"`
}
type CheckoutInput struct {
	Customer      Customer   `json:"customer"`
	Lines         []CartLine `json:"lines"`
	GiftWrap      bool       `json:"giftWrap"`
	GiftMessage   string     `json:"giftMessage"`
	ExpectedTotal int64      `json:"expectedTotal"`
}
type OrderLine struct {
	ProductID string `json:"productId" bson:"productId"`
	Name      string `json:"name" bson:"name"`
	SKU       string `json:"sku" bson:"sku"`
	Image     string `json:"image" bson:"image"`
	Price     int64  `json:"price" bson:"price"`
	Quantity  int    `json:"quantity" bson:"quantity"`
}
type TimelineEvent struct {
	Status string    `json:"status" bson:"status"`
	At     time.Time `json:"at" bson:"at"`
}
type Order struct {
	ID             string          `json:"id" bson:"_id"`
	Number         string          `json:"number" bson:"number"`
	Customer       Customer        `json:"customer" bson:"customer"`
	Lines          []OrderLine     `json:"lines" bson:"lines"`
	Subtotal       int64           `json:"subtotal" bson:"subtotal"`
	Shipping       int64           `json:"shipping" bson:"shipping"`
	GiftFee        int64           `json:"giftFee" bson:"giftFee"`
	Total          int64           `json:"total" bson:"total"`
	Currency       string          `json:"currency" bson:"currency"`
	GiftMessage    string          `json:"giftMessage" bson:"giftMessage"`
	Status         string          `json:"status" bson:"status"`
	PaymentStatus  string          `json:"paymentStatus" bson:"paymentStatus"`
	Demo           bool            `json:"demo" bson:"demo"`
	Tracking       string          `json:"tracking" bson:"tracking"`
	CreatedAt      time.Time       `json:"createdAt" bson:"createdAt"`
	Timeline       []TimelineEvent `json:"timeline" bson:"timeline"`
	TokenHash      string          `json:"-" bson:"tokenHash"`
	IdempotencyKey string          `json:"-" bson:"idempotencyKey"`
	RequestHash    string          `json:"-" bson:"requestHash"`
}

func ValidateCheckout(c CheckoutInput) error {
	if len(c.Lines) == 0 || len(c.Lines) > 30 {
		return invalid("your bag must contain between 1 and 30 items")
	}
	seen := map[string]bool{}
	for _, l := range c.Lines {
		if l.Quantity < 1 || l.Quantity > 20 || len(l.ProductID) == 0 || len(l.ProductID) > 80 || seen[l.ProductID] {
			return invalid("check the items and quantities in your bag")
		}
		seen[l.ProductID] = true
	}
	if len(strings.TrimSpace(c.Customer.Name)) < 2 || len(c.Customer.Name) > 100 || len(c.Customer.Address) < 8 || len(c.Customer.Address) > 300 || len(c.Customer.City) < 2 || len(c.Customer.City) > 100 {
		return invalid("please enter a full name, address and city")
	}
	address, err := mail.ParseAddress(c.Customer.Email)
	if err != nil || address.Address != c.Customer.Email || len(c.Customer.Email) > 254 {
		return invalid("enter a valid email address")
	}
	if !regexp.MustCompile(`^[6-9][0-9]{9}$`).MatchString(c.Customer.Phone) {
		return invalid("enter a ten-digit Indian mobile number")
	}
	if !regexp.MustCompile(`^[1-9][0-9]{5}$`).MatchString(c.Customer.Pincode) {
		return invalid("enter a valid six-digit pincode")
	}
	if len(c.GiftMessage) > 240 {
		return invalid("gift messages can be up to 240 characters")
	}
	return nil
}
func Shipping(subtotal int64) int64 {
	if subtotal >= 99900 {
		return 0
	}
	return 7900
}
func GiftFee(wrap bool) int64 {
	if wrap {
		return 4900
	}
	return 0
}
func CanTransition(from, to string) bool {
	switch from {
	case "placed":
		return to == "packing" || to == "cancelled"
	case "packing":
		return to == "shipped" || to == "cancelled"
	case "shipped":
		return to == "delivered"
	case "delivered":
		return to == "refunded"
	}
	return false
}
